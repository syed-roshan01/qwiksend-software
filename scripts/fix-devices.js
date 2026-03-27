'use strict';
const fs = require('fs');
const raw = fs.readFileSync('data/devices.json', 'utf8');
// Find the first valid JSON by locating the position of the first top-level ] 
// then slicing everything after it off
const firstClose = raw.indexOf(']');
const fixed = raw.slice(0, firstClose + 1);
const parsed = JSON.parse(fixed);
fs.writeFileSync('data/devices.json', JSON.stringify(parsed, null, 2));
console.log('Fixed. Devices:', parsed.map(function(d){ return d.name; }).join(', '));

