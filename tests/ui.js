import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
runInNewContext(readFileSync('public/app.js','utf8')+';assert.equal(total(parseBrief(sample)),10500)',{assert})
