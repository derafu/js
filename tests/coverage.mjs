/**
 * Starts (`clean`) and ends (`report`) a measure of the coverage: see
 * `mcr.config.mjs`.
 */
import { CoverageReport } from 'monocart-coverage-reports';
import config from '../mcr.config.mjs';

const report = new CoverageReport(config);

if (process.argv[2] === 'clean') {
    report.cleanCache();
} else {
    await report.generate();
}
