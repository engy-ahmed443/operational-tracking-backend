import * as fs from 'fs';
import * as path from 'path';

// ============================================
// Helper: read CSV file
// ============================================
function readCsv(filePath: string): Record<string, string>[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => row[h] = values[i] || '');
    return row;
  });
}

// ============================================
// Converter 1: PdM_failures.csv
// "Machine X experienced a Y failure on DATE"
// ============================================
function convertFailures(): string {
  const rows = readCsv(path.join('datasets', 'PdM_failures.csv'));
  const lines = rows.map(r =>
    `Machine ${r['machineID']} experienced a ${r['failure']} failure on ${r['datetime']}.`
  );
  return '=== MACHINE FAILURE RECORDS ===\n' + lines.join('\n');
}

// ============================================
// Converter 2: PdM_machines.csv
// "Machine X is model Y, age Z years"
// ============================================
function convertMachines(): string {
  const rows = readCsv(path.join('datasets', 'PdM_machines.csv'));
  const lines = rows.map(r =>
    `Machine ${r['machineID']} is model ${r['model']}, age ${r['age']} years.`
  );
  return '=== MACHINE SPECIFICATIONS ===\n' + lines.join('\n');
}

// ============================================
// Converter 3: PdM_maint.csv
// "Machine X had Y maintenance on DATE"
// ============================================
function convertMaintenance(): string {
  const rows = readCsv(path.join('datasets', 'PdM_maint.csv'));
  const lines = rows.map(r =>
    `Machine ${r['machineID']} had ${r['comp']} maintenance performed on ${r['datetime']}.`
  );
  return '=== MAINTENANCE HISTORY ===\n' + lines.join('\n');
}

// ============================================
// Converter 4: PdM_errors.csv
// "Machine X reported error Y on DATE"
// ============================================
function convertErrors(): string {
  const rows = readCsv(path.join('datasets', 'PdM_errors.csv'));
  const lines = rows.map(r =>
    `Machine ${r['machineID']} reported error ${r['errorID']} on ${r['datetime']}.`
  );
  return '=== ERROR LOGS ===\n' + lines.join('\n');
}

// ============================================
// Converter 5: ai4i2020.csv
// Richer sentences with all failure types
// ============================================
function convertAI4I(): string {
  const rows = readCsv(path.join('datasets', 'ai4i2020.csv'));
  const lines = rows
    .filter(r => r['Machine failure'] === '1') // only failures
    .map(r => {
      const failureTypes: string[] = [];
      if (r['TWF'] === '1') failureTypes.push('Tool Wear Failure');
      if (r['HDF'] === '1') failureTypes.push('Heat Dissipation Failure');
      if (r['PWF'] === '1') failureTypes.push('Power Failure');
      if (r['OSF'] === '1') failureTypes.push('Overstrain Failure');
      if (r['RNF'] === '1') failureTypes.push('Random Failure');

      return `Product ${r['Product ID']} (Type: ${r['Type']}) failed. ` +
        `Failure types: ${failureTypes.join(', ')}. ` +
        `Conditions: Air temp ${r['Air temperature [K]']}K, ` +
        `Process temp ${r['Process temperature [K]']}K, ` +
        `Rotational speed ${r['Rotational speed [rpm]']}rpm, ` +
        `Torque ${r['Torque [Nm]']}Nm, ` +
        `Tool wear ${r['Tool wear [min]']}min.`;
    });
  return '=== AI4I FAILURE ANALYSIS ===\n' + lines.join('\n');
}

// ============================================
// MAIN: Run all converters and save output
// ============================================
function main() {
  console.log('🔄 Converting CSV files to text...');

  const outputDir = path.join('datasets', 'text-output');
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

  const converters = [
    { name: 'failures', fn: convertFailures },
    { name: 'machines', fn: convertMachines },
    { name: 'maintenance', fn: convertMaintenance },
    { name: 'errors', fn: convertErrors },
    { name: 'ai4i-failures', fn: convertAI4I },
  ];

  for (const { name, fn } of converters) {
    try {
      const text = fn();
      const outPath = path.join(outputDir, `${name}.txt`);
      fs.writeFileSync(outPath, text, 'utf-8');
      const lines = text.split('\n').length;
      console.log(`✅ ${name}.txt → ${lines} lines`);
    } catch (err) {
console.error(`❌ ${name} failed:`, (err as Error).message);    }
  }

  console.log('\n🎉 Done! Files saved in datasets/text-output/');
}

main(); 
