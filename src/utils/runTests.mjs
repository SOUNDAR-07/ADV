import { runAuditoriumRegressionTests } from './regressionTests.js'

const r = runAuditoriumRegressionTests()
console.log(`TOTAL: ${r.total} | PASSED: ${r.passedCount} | FAILED: ${r.failedCount}`)
r.results.forEach((t, i) => {
  console.log(`${i + 1}. [${t.passed ? 'PASS' : 'FAIL'}] ${t.testName}`)
  if (t.details) console.log(`   ${t.details}`)
})

if (!r.allPassed) {
  process.exit(1)
} else {
  console.log('\nALL REGRESSION TESTS PASSED SUCCESSFULLY!')
}
