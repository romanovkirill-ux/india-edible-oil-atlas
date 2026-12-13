/**
 * Read-only forensic audit of India oil atlas sunflower allocation, 2025.
 * Run with Node >=22.6:
 *   node --experimental-strip-types audit-sunflower-2025.mjs \
 *     --model /absolute/path/to/src/data/model.ts --out /output/directory
 *
 * Imports a temporary instrumented COPY to inspect private inputs. The source
 * model is never changed. Sensitivities are diagnostics, not calibrated data.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
}
const modelPath = resolve(option('--model', join(here, '../src/data/model.ts')));
const outPath = resolve(option('--out', join(here, '../artifacts/sunflower-2025')));
const text = await readFile(modelPath, 'utf8');
const sourceSha256 = createHash('sha256').update(text).digest('hex');
const temporaryDirectory = await mkdtemp(join(tmpdir(), 'india-atlas-sunflower-audit-'));
const temporaryModel = join(temporaryDirectory, 'model-instrumented.ts');
const privateExport = '\nexport const FORENSIC_INPUTS = {PREF,POP_A,TONNE_A,SHARE_A,share2011,share2035,prefFor,intensity,ipf,sharesFor};\n';
let model;
try {
  await writeFile(temporaryModel, text + privateExport);
  model = await import(pathToFileURL(temporaryModel).href);
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}

const { STATES, OILS, SCENARIOS, slice, rankStates, statePopM, nationalMt, popM, FORENSIC_INPUTS: F } = model;
const year = 2025;
const scenario = 'sea';
const oil = 'sun';
const oilIndex = OILS.findIndex(o => o.id === oil);
const upIndex = STATES.findIndex(s => s.id === 'Uttar Pradesh');
const totalMt = nationalMt(scenario, year);
const populations = STATES.map(s => statePopM(s.id, year));
const intensities = STATES.map(s => F.intensity(s, scenario, year));
const sum = values => values.reduce((a, b) => a + b, 0);
const totalPopulation = sum(populations);
const weightedPopulation = sum(populations.map((p, i) => p * intensities[i]));
const meanIntensity = weightedPopulation / totalPopulation;
// Reproduce build() operations in their original order, avoiding roundoff drift.
const rowWeights = intensities.map((v, i) => v / meanIntensity * populations[i]);
const rowWeightSum = sum(rowWeights);
const rowTargetsMt = rowWeights.map(v => v / rowWeightSum * totalMt);
const nationalOilShares = F.sharesFor(scenario, year);
const columnTargetsMt = nationalOilShares.map(v => v * totalMt);
const preferences = STATES.map(s => F.prefFor(s, scenario, year));
const seeds = preferences.map(row => row.map(v => Math.max(v, 0.004)));
const beforeColumnBalancingMt = seeds.map((row, i) => row.map(v => v / sum(row) * rowTargetsMt[i]));
const fittedMt = F.ipf(seeds, rowTargetsMt, columnTargetsMt);

function matrixResidual(matrix) {
  return {
    maxRowErrorMt: Math.max(...matrix.map((row, i) => Math.abs(sum(row) - rowTargetsMt[i]))),
    maxColumnErrorMt: Math.max(...OILS.map((_, j) => Math.abs(sum(matrix.map(row => row[j])) - columnTargetsMt[j]))),
    nonFiniteCells: matrix.flat().filter(v => !Number.isFinite(v)).length,
    negativeCells: matrix.flat().filter(v => v < 0).length,
  };
}
const ranksKt = rankStates(scenario, year, oil, 'kt');
const ranksKg = rankStates(scenario, year, oil, 'kg');
const raw2011Total = sum(STATES.map(s => s.pop));
const raw2035WeightedTotal = sum(STATES.map(s => s.pop * s.g2035));
const populationInterpolationT = (year - 2011) / (2035 - 2011);
const stateRows = ranksKt.map(r => {
  const i = STATES.findIndex(s => s.id === r.id);
  const s = STATES[i];
  const all = slice(scenario, year, s.id, 'all');
  const sun = slice(scenario, year, s.id, oil);
  const raw2024Prior = F.PREF[s.family].at(-1)[1];
  return {
    state_id: s.id, state_ru: s.ru, family: s.family,
    population_2011_input_people: s.pop,
    population_2011_model_million: statePopM(s.id, 2011),
    population_2025_model_million: all.popM,
    population_growth_2011_input_to_2025_factor: all.popM * 1e6 / s.pop,
    population_share_2011: F.share2011[i],
    population_share_2035_target: F.share2035[i],
    population_share_2025: all.popM / popM(year),
    population_g2035_author_weight: s.g2035,
    intensity_author_weight: intensities[i],
    all_oils_kt: all.kt,
    all_oils_kg_per_person: all.kg,
    sunflower_kt: sun.kt,
    sunflower_kg_per_person: sun.kg,
    sunflower_share_of_state_all_oils: sun.share,
    sunflower_share_of_india_sunflower: sun.mt / columnTargetsMt[oilIndex],
    rank_sunflower_kt: r.rank,
    rank_sunflower_kg_per_person: ranksKg.find(v => v.id === r.id).rank,
    raw_family_sunflower_prior_weight: raw2024Prior[oilIndex],
    normalized_family_sunflower_prior: preferences[i][oilIndex],
    seed_sunflower_share_after_floor_and_row_normalization: seeds[i][oilIndex] / sum(seeds[i]),
    sunflower_kt_before_column_balancing: beforeColumnBalancingMt[i][oilIndex] * 1000,
    sunflower_kt_ipf_change: sun.kt - beforeColumnBalancingMt[i][oilIndex] * 1000,
  };
});
const up = stateRows.find(r => r.state_id === 'Uttar Pradesh');
const tamilNadu = stateRows.find(r => r.state_id === 'Tamil Nadu');
const runnerUp = stateRows.find(r => r.state_id !== up.state_id);
const frozenOthersThresholdShare = runnerUp.sunflower_kt / up.all_oils_kt;
const frozenOthers = {
  interpretation: 'Pure arithmetic threshold with other states and UP total oils held fixed. NOT a model correction: national oil margins would be violated without reallocating the displaced volume.',
  competitor: runnerUp.state_id,
  tie_sunflower_kt: runnerUp.sunflower_kt,
  tie_up_sunflower_share: frozenOthersThresholdShare,
  tie_up_sunflower_kg_per_person: runnerUp.sunflower_kt / up.population_2025_model_million,
  change_from_baseline_percentage_points: (frozenOthersThresholdShare - up.sunflower_share_of_state_all_oils) * 100,
  change_from_baseline_fraction: frozenOthersThresholdShare / up.sunflower_share_of_state_all_oils - 1,
  volume_to_reallocate_kt: up.sunflower_kt - runnerUp.sunflower_kt,
  remaining_national_sunflower_if_not_reallocated_kt: columnTargetsMt[oilIndex] * 1000 - up.sunflower_kt + runnerUp.sunflower_kt,
  strict_loss_condition: 'UP sunflower share strictly below the tie share (ties share rank 1).',
};

function sensitivityAt(multiplier, affectedStateIndexes) {
  const affected = new Set(affectedStateIndexes);
  const modifiedSeeds = seeds.map((row, i) => row.map((v, j) => affected.has(i) && j === oilIndex ? v * multiplier : v));
  const matrix = F.ipf(modifiedSeeds, rowTargetsMt, columnTargetsMt);
  const otherIndexes = STATES.map((_, i) => i).filter(i => i !== upIndex);
  const topOtherIndex = otherIndexes.reduce((best, i) => matrix[i][oilIndex] > matrix[best][oilIndex] ? i : best);
  return { matrix, topOtherIndex, deltaMt: matrix[upIndex][oilIndex] - matrix[topOtherIndex][oilIndex] };
}
function findBalancedTie(label, affectedStateIndexes) {
  let low = 0.01;
  let high = 1;
  assert(sensitivityAt(low, affectedStateIndexes).deltaMt < 0);
  assert(sensitivityAt(high, affectedStateIndexes).deltaMt > 0);
  for (let k = 0; k < 70; k++) {
    const midpoint = (low + high) / 2;
    if (sensitivityAt(midpoint, affectedStateIndexes).deltaMt > 0) high = midpoint;
    else low = midpoint;
  }
  const multiplier = (low + high) / 2;
  const { matrix, topOtherIndex, deltaMt } = sensitivityAt(multiplier, affectedStateIndexes);
  const rows = STATES.map((s, i) => ({
    state_id: s.id,
    sunflower_kt_baseline: fittedMt[i][oilIndex] * 1000,
    sunflower_kt_sensitivity: matrix[i][oilIndex] * 1000,
    sunflower_kt_change: (matrix[i][oilIndex] - fittedMt[i][oilIndex]) * 1000,
    sunflower_share_sensitivity: matrix[i][oilIndex] / rowTargetsMt[i],
  })).sort((a, b) => b.sunflower_kt_sensitivity - a.sunflower_kt_sensitivity);
  const margins = matrixResidual(matrix);
  assert(margins.maxRowErrorMt < 1e-10 && margins.maxColumnErrorMt < 1e-10);
  return {
    label,
    interpretation: 'Diagnostic seed perturbation with all 36 state totals and all 10 national oil totals held fixed by the same 48-iteration IPF. No empirical justification is implied. Threshold seed weight is NOT an observed final share.',
    affected_states: affectedStateIndexes.map(i => STATES[i].id),
    sunflower_seed_multiplier: multiplier,
    up_raw_family_sunflower_weight_times_multiplier: F.PREF.north.at(-1)[1][oilIndex] * multiplier,
    tie_competitor: STATES[topOtherIndex].id,
    tie_sunflower_kt: matrix[upIndex][oilIndex] * 1000,
    tie_up_sunflower_share: matrix[upIndex][oilIndex] / rowTargetsMt[upIndex],
    tie_difference_kt: deltaMt * 1000,
    up_oil_basket_changes_kt: OILS.map((o, j) => ({ oil: o.id, change_kt: (matrix[upIndex][j] - fittedMt[upIndex][j]) * 1000 })),
    margins,
    state_changes: rows,
  };
}
const upOnlySensitivity = findBalancedTie('Only UP sunflower seed changes; breaks the original same-family equality for this diagnostic.', [upIndex]);
const northFamilySensitivity = findBalancedTie('All north-family sunflower seeds change together; retains original same-family equality.', STATES.map((s, i) => s.family === 'north' ? i : -1).filter(i => i >= 0));

const families = [...new Set(STATES.map(s => s.family))].map(family => {
  const indexes = STATES.map((s, i) => s.family === family ? i : -1).filter(i => i >= 0);
  const i = indexes[0];
  return {
    family, states: indexes.map(j => STATES[j].id),
    prior_2024_raw: F.PREF[family].at(-1)[1],
    prior_2024_raw_sum: sum(F.PREF[family].at(-1)[1]),
    normalized_prior: preferences[i],
    seed_after_floor: seeds[i],
    seed_after_floor_sum: sum(seeds[i]),
    final_sunflower_share: fittedMt[i][oilIndex] / rowTargetsMt[i],
    sunflower_kt_before_column_balancing: sum(indexes.map(j => beforeColumnBalancingMt[j][oilIndex] * 1000)),
    sunflower_kt_after_ipf: sum(indexes.map(j => fittedMt[j][oilIndex] * 1000)),
  };
});
const comparisonIds = ['Uttar Pradesh', 'Tamil Nadu', 'Karnataka', 'Maharashtra', 'Andhra Pradesh', 'Telangana'];
const geographicDefinitions = [
  {
    id: 'south_5_states',
    state_ids: ['Andhra Pradesh', 'Telangana', 'Karnataka', 'Kerala', 'Tamil Nadu'],
    definition_note: 'Five southern states. Includes Kerala, which is in the model coconut preference family; excludes Puducherry and island territories.',
  },
  {
    id: 'south_5_states_plus_puducherry',
    state_ids: ['Andhra Pradesh', 'Telangana', 'Karnataka', 'Kerala', 'Tamil Nadu', 'Puducherry'],
    definition_note: 'Five southern states plus Puducherry; island territories remain excluded.',
  },
  {
    id: 'north_9_territories',
    state_ids: ['Himachal Pradesh', 'Punjab', 'Uttaranchal', 'Uttar Pradesh', 'Rajasthan', 'Haryana', 'Delhi', 'Chandigarh', 'Jammu and Kashmir'],
    definition_note: 'Explicit North geography supplied for external comparison. Uttaranchal is the inherited model id for Uttarakhand; Jammu and Kashmir includes Ladakh in this model.',
  },
];
const geographicAggregates = geographicDefinitions.map(group => {
  const rows = group.state_ids.map(id => stateRows.find(row => row.state_id === id));
  assert(rows.every(Boolean));
  const sunflowerKt = sum(rows.map(row => row.sunflower_kt));
  const allKt = sum(rows.map(row => row.all_oils_kt));
  const populationM = sum(rows.map(row => row.population_2025_model_million));
  return {
    ...group,
    population_million: populationM,
    all_oils_kt: allKt,
    sunflower_kt: sunflowerKt,
    share_of_india_sunflower_tonnage: sunflowerKt / (columnTargetsMt[oilIndex] * 1000),
    sunflower_share_of_regional_all_oils: sunflowerKt / allKt,
    sunflower_kg_per_person: sunflowerKt / populationM,
  };
});
const maxPublicPrivateDifferenceMt = Math.max(...STATES.flatMap((s, i) => OILS.map((o, j) => Math.abs(fittedMt[i][j] - slice(scenario, year, s.id, o.id).mt))));
const maxHistoricalScenarioDifferenceMt = Math.max(...SCENARIOS.flatMap(sc => STATES.flatMap(s => OILS.map(o => Math.abs(slice(sc.id, year, s.id, o.id).mt - slice(scenario, year, s.id, o.id).mt)))));
assert.equal(STATES.length, 36);
assert.equal(up.rank_sunflower_kt, 1);
assert.equal(up.rank_sunflower_kg_per_person, 19);
assert(Math.abs(columnTargetsMt[oilIndex] - 3.30073) < 1e-12);
assert(maxPublicPrivateDifferenceMt < 1e-12);
assert.equal(maxHistoricalScenarioDifferenceMt, 0);
assert(Math.abs(sum(stateRows.map(r => r.sunflower_kt)) - 3300.73) < 1e-8);
const result = {
  metadata: {
    scenario, year, oil, generated_utc: new Date().toISOString(), node_version: process.version,
    period_label_in_current_methodology: 'Oil-year 2024/25, stored under model key 2025; not an observed calendar-year 2025 state dataset.',
    model_path: modelPath, model_sha256: sourceSha256, audit_script: 'audit-sunflower-2025.mjs',
    source_model_modified: false,
    scope: 'Deterministic explanation of the existing atlas, not verification of real 2025 state-level sunflower consumption.',
    caveats: [
      'State outputs are national oil availability allocated by authored population growth weights, all-oil intensity weights, and seven family preference profiles; there are no observed 2025 state-by-oil consumption inputs.',
      'Current docs/METHODOLOGY.md and provenance.ts label the 2025 national anchor as oil-year 2024/25. This period convention is not independently verified by this arithmetic audit.',
      'The 2025 sunflower national target is 28.702 Mt times authored 11.5% composition. Numerical balancing does not verify this national composition or state ranking.',
      'Population 2011 entries are input counts; 2025 populations interpolate normalized 2011/2035 shares using authored g2035 and rescale to India 1,455 million.',
      'The 36 model territories use inherited boundaries: Jammu and Kashmir includes Ladakh, Dadra and Nagar Haveli and Daman and Diu remain separate.',
      'All scenario ids share the same 2025 data. Selecting sea, oecd, nmeo, health or high does not alter this ranking in 2025.',
      'Counterfactual seed changes below illustrate non-identification and balancing effects; they are not recommended parameter corrections.',
    ],
  },
  formulas: {
    state_population_2025: '1455 * ((1-14/24) * pop2011/sum(pop2011) + (14/24) * pop2011*g2035/sum(pop2011*g2035)) in million people',
    state_all_oils: 'India total Mt * population2025 * intensity / sum(population2025 * intensity)',
    state_sunflower_kt: 'population in millions * all-oils kg/person * IPF sunflower share',
    ipf: '48 iterations alternating row totals (state all-oil totals) and columns (national oil totals); seed max(normalized family prior, 0.004)',
  },
  national: {
    population_million: popM(year), total_all_oils_Mt: totalMt, total_all_oils_kg_per_person: slice(scenario, year, null, 'all').kg,
    sunflower_share: nationalOilShares[oilIndex], sunflower_Mt: columnTargetsMt[oilIndex], sunflower_kt: columnTargetsMt[oilIndex] * 1000,
    sunflower_kg_per_person: slice(scenario, year, null, oil).kg,
    oil_order: OILS.map(o => o.id), oil_shares: nationalOilShares, oil_targets_Mt: columnTargetsMt,
    all_oil_totals_before_column_balancing_Mt: OILS.map((_, j) => sum(beforeColumnBalancingMt.map(row => row[j]))),
    sunflower_kt_before_column_balancing: sum(beforeColumnBalancingMt.map(row => row[oilIndex])) * 1000,
  },
  population_model: {
    raw_2011_input_people_sum: raw2011Total,
    national_2011_model_million: popM(2011),
    raw_2035_weighted_input_sum: raw2035WeightedTotal,
    interpolation_t_2025: populationInterpolationT,
    india_population_factor_2025_over_raw_2011: popM(year) * 1e6 / raw2011Total,
    up_2025_if_2011_share_stayed_constant_million: popM(year) * F.share2011[upIndex],
    up_2025_actual_model_million: populations[upIndex],
    up_additional_population_from_authored_share_shift_million: populations[upIndex] - popM(year) * F.share2011[upIndex],
    up_population_share_growth_2011_to_2025_factor: (populations[upIndex] / popM(year)) / F.share2011[upIndex],
  },
  allocation: {
    weighted_population_sum_million: weightedPopulation,
    national_weighted_mean_intensity: meanIntensity,
    families,
    up_basket_before_after: OILS.map((o, j) => ({
      oil: o.id,
      prior_share_after_floor_and_row_normalization: seeds[upIndex][j] / sum(seeds[upIndex]),
      kt_before_column_balancing: beforeColumnBalancingMt[upIndex][j] * 1000,
      kt_after_ipf: fittedMt[upIndex][j] * 1000,
      final_share: fittedMt[upIndex][j] / rowTargetsMt[upIndex],
    })),
  },
  geographic_aggregates: {
    comparability_note: 'These are 2025 MODELLED TONNES of nationally allocated oil availability, not observed retail value or sales. External regional shares require aligned year, boundaries, product definition, food/non-food scope, channel coverage and volume/value denominator. Different preference families are joined into explicit geographical regions here.',
    groups: geographicAggregates,
  },
  comparison: comparisonIds.map(id => stateRows.find(r => r.state_id === id)),
  up_vs_tamil_nadu: {
    population_ratio: up.population_2025_model_million / tamilNadu.population_2025_model_million,
    all_oils_kg_per_person_ratio: up.all_oils_kg_per_person / tamilNadu.all_oils_kg_per_person,
    sunflower_share_ratio: up.sunflower_share_of_state_all_oils / tamilNadu.sunflower_share_of_state_all_oils,
    sunflower_kg_per_person_ratio: up.sunflower_kg_per_person / tamilNadu.sunflower_kg_per_person,
    sunflower_kt_ratio: up.sunflower_kt / tamilNadu.sunflower_kt,
    sunflower_kt_difference: up.sunflower_kt - tamilNadu.sunflower_kt,
    before_column_balancing_sunflower_kt_ratio: up.sunflower_kt_before_column_balancing / tamilNadu.sunflower_kt_before_column_balancing,
  },
  sensitivity_frozen_others: frozenOthers,
  sensitivity_balanced_up_only: upOnlySensitivity,
  sensitivity_balanced_north_family: northFamilySensitivity,
  state_rows: stateRows,
  checks: {
    states: STATES.length, cells: STATES.length * OILS.length,
    state_population_sum_million: totalPopulation,
    state_all_oils_sum_kt: sum(stateRows.map(r => r.all_oils_kt)),
    state_sunflower_sum_kt: sum(stateRows.map(r => r.sunflower_kt)),
    maxPublicPrivateDifferenceMt, maxHistoricalScenarioDifferenceMt,
    baseline_matrix_residual: matrixResidual(fittedMt),
    assertions_passed: true,
  },
};

const csvColumns = Object.keys(stateRows[0]);
const csvCell = value => {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
await mkdir(outPath, { recursive: true });
await writeFile(join(outPath, 'sunflower-2025-state-audit.json'), JSON.stringify(result, null, 2) + '\n');
await writeFile(join(outPath, 'sunflower-2025-states.csv'), csvColumns.join(',') + '\n' + stateRows.map(row => csvColumns.map(k => csvCell(row[k])).join(',')).join('\n') + '\n');
assert.equal(createHash('sha256').update(await readFile(modelPath)).digest('hex'), sourceSha256, 'Source model changed during audit.');
console.log(JSON.stringify({
  artifacts: [join(outPath, 'sunflower-2025-state-audit.json'), join(outPath, 'sunflower-2025-states.csv')],
  model_sha256: sourceSha256,
  up, runnerUp,
  national: result.national, population_model: result.population_model,
  up_vs_tamil_nadu: result.up_vs_tamil_nadu,
  geographic_aggregates: result.geographic_aggregates,
  frozen_others: frozenOthers,
  balanced_up_only: { multiplier: upOnlySensitivity.sunflower_seed_multiplier, tie_kt: upOnlySensitivity.tie_sunflower_kt, tie_up_share: upOnlySensitivity.tie_up_sunflower_share, competitor: upOnlySensitivity.tie_competitor },
  balanced_north: { multiplier: northFamilySensitivity.sunflower_seed_multiplier, tie_kt: northFamilySensitivity.tie_sunflower_kt, tie_up_share: northFamilySensitivity.tie_up_sunflower_share, competitor: northFamilySensitivity.tie_competitor },
  checks: result.checks,
}, null, 2));
