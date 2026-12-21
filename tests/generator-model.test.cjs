const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../generator-model.js');

const reference = {
  fluxWb: 0.024,
  poles: 4,
  conductors: 420,
  speedRpm: 1200,
  parallelPaths: 4
};

test('generated EMF matches the lap and wave reference cases', () => {
  assert.equal(model.calculateGeneratedEmf(reference), 201.6);
  assert.equal(model.calculateGeneratedEmf({ ...reference, parallelPaths: 2 }), 403.2);
});

test('generated EMF scales with speed and flux', () => {
  const base = model.calculateGeneratedEmf(reference);
  assert.equal(model.calculateGeneratedEmf({ ...reference, speedRpm: 2400 }), base * 2);
  assert.equal(model.calculateGeneratedEmf({ ...reference, fluxWb: 0.048 }), base * 2);
});

test('generated EMF rejects impossible parallel-path values', () => {
  assert.throws(() => model.calculateGeneratedEmf({ ...reference, parallelPaths: 0 }), RangeError);
  assert.throws(() => model.calculateGeneratedEmf({ ...reference, poles: 2.5 }), RangeError);
});

test('OCC rejects malformed or unordered curve points', () => {
  assert.throws(() => model.openCircuitVoltage(0.1, 1500, [[0, 10], [0, 20]]), RangeError);
});

test('OCC interpolation scales linearly with speed', () => {
  const curve = [[0, 10], [0.2, 70], [0.4, 130]];
  assert.equal(model.openCircuitVoltage(0.1, 1500, curve), 40);
  assert.equal(model.openCircuitVoltage(0.1, 750, curve), 20);
});

test('voltage build-up converges to the field-line intersection', () => {
  const trace = model.buildVoltageTrace({
    fieldResistance: 240,
    speedRpm: 1500,
    curve: [[0, 10], [0.2, 70], [0.4, 130], [0.6, 180], [0.8, 215], [1, 240], [1.2, 255]]
  });
  assert.ok(trace.voltage > 200 && trace.voltage < 240);
  assert.ok(Math.abs(trace.fieldCurrent - trace.voltage / 240) < 1e-12);
});

test('shunt power flow accounts for load and losses', () => {
  const result = model.calculateShuntPower({
    terminalVoltage: 220,
    loadCurrent: 50,
    fieldCurrent: 1,
    armatureResistance: 0.2,
    brushDrop: 2,
    constantLosses: 600
  });
  assert.equal(result.armatureCurrent, 51);
  assert.equal(result.generatedVoltage, 232.2);
  assert.equal(result.outputPower, 11000);
  assert.ok(result.efficiency > 0 && result.efficiency < 1);
});
