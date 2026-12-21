(function (root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.DCGeneratorModel = model;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  function requirePositive(name, value, allowZero) {
    if (!Number.isFinite(value) || (allowZero ? value < 0 : value <= 0)) {
      throw new RangeError(`${name} must be ${allowZero ? 'non-negative' : 'positive'} and finite`);
    }
  }

  function requireInteger(name, value) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive integer`);
    }
  }

  function calculateGeneratedEmf({ fluxWb, poles, conductors, speedRpm, parallelPaths }) {
    requirePositive('fluxWb', fluxWb, true);
    requireInteger('poles', poles);
    requireInteger('conductors', conductors);
    requirePositive('speedRpm', speedRpm, true);
    requireInteger('parallelPaths', parallelPaths);
    return poles * fluxWb * conductors * speedRpm / (60 * parallelPaths);
  }

  function openCircuitVoltage(fieldCurrent, speedRpm, curve, ratedSpeedRpm = 1500) {
    requirePositive('fieldCurrent', fieldCurrent, true);
    requirePositive('speedRpm', speedRpm, true);
    requirePositive('ratedSpeedRpm', ratedSpeedRpm, false);
    if (!Array.isArray(curve) || curve.length < 2) {
      throw new TypeError('curve must contain at least two [fieldCurrent, voltage] points');
    }
    curve.forEach((point, index) => {
      if (!Array.isArray(point) || point.length < 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1]) || point[0] < 0 || point[1] < 0) {
        throw new TypeError('each curve point must contain non-negative finite field current and voltage values');
      }
      if (index && point[0] <= curve[index - 1][0]) {
        throw new RangeError('curve field-current values must increase');
      }
    });

    let lower = curve[0];
    let upper = curve[1];
    for (let index = 1; index < curve.length; index += 1) {
      if (fieldCurrent <= curve[index][0]) {
        lower = curve[index - 1];
        upper = curve[index];
        break;
      }
      lower = curve[index - 1];
      upper = curve[index];
    }
    const width = upper[0] - lower[0];
    if (width <= 0) throw new RangeError('curve field-current values must increase');
    const fraction = (fieldCurrent - lower[0]) / width;
    const ratedVoltage = lower[1] + (upper[1] - lower[1]) * fraction;
    return ratedVoltage * speedRpm / ratedSpeedRpm;
  }

  function buildVoltageTrace({
    fieldResistance,
    speedRpm,
    curve,
    ratedSpeedRpm = 1500,
    residualVoltage = 10,
    residualFluxLost = false,
    reversedField = false,
    maxSteps = 200,
    tolerance = 0.05
  }) {
    requirePositive('fieldResistance', fieldResistance, false);
    requirePositive('speedRpm', speedRpm, true);
    requirePositive('residualVoltage', residualVoltage, true);
    requirePositive('ratedSpeedRpm', ratedSpeedRpm, false);
    requireInteger('maxSteps', maxSteps);
    requirePositive('tolerance', tolerance, false);

    let voltage = residualFluxLost ? 0 : residualVoltage * speedRpm / ratedSpeedRpm;
    if (reversedField && !residualFluxLost) {
      voltage /= 1 + 300 * speedRpm / ratedSpeedRpm / fieldResistance;
    }
    const points = [[0, voltage]];
    if (!residualFluxLost && !reversedField) {
      for (let step = 0; step < maxSteps; step += 1) {
        const fieldCurrent = voltage / fieldResistance;
        const nextVoltage = openCircuitVoltage(fieldCurrent, speedRpm, curve, ratedSpeedRpm);
        points.push([fieldCurrent, voltage], [fieldCurrent, nextVoltage]);
        if (Math.abs(nextVoltage - voltage) < tolerance) {
          voltage = nextVoltage;
          break;
        }
        voltage = nextVoltage;
      }
    }
    return {
      points,
      voltage,
      fieldCurrent: reversedField ? -voltage / fieldResistance : voltage / fieldResistance
    };
  }

  function calculateShuntPower({
    terminalVoltage,
    loadCurrent,
    fieldCurrent,
    armatureResistance,
    brushDrop,
    constantLosses
  }) {
    requirePositive('terminalVoltage', terminalVoltage, false);
    requirePositive('loadCurrent', loadCurrent, true);
    requirePositive('fieldCurrent', fieldCurrent, true);
    requirePositive('armatureResistance', armatureResistance, true);
    requirePositive('brushDrop', brushDrop, true);
    requirePositive('constantLosses', constantLosses, true);
    const armatureCurrent = loadCurrent + fieldCurrent;
    const generatedVoltage = terminalVoltage + armatureCurrent * armatureResistance + brushDrop;
    const developedPower = generatedVoltage * armatureCurrent;
    const armatureLoss = armatureCurrent ** 2 * armatureResistance;
    const fieldLoss = terminalVoltage * fieldCurrent;
    const brushLoss = brushDrop * armatureCurrent;
    const outputPower = terminalVoltage * loadCurrent;
    const inputPower = outputPower + armatureLoss + fieldLoss + brushLoss + constantLosses;
    return {
      armatureCurrent,
      generatedVoltage,
      developedPower,
      armatureLoss,
      fieldLoss,
      brushLoss,
      outputPower,
      inputPower,
      efficiency: inputPower ? outputPower / inputPower : 0
    };
  }

  return { calculateGeneratedEmf, openCircuitVoltage, buildVoltageTrace, calculateShuntPower };
});
