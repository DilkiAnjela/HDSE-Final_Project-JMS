const { generateNextCode, ENTITY_CONFIG } = require('../src/services/idGeneratorService');

async function testIdGen() {
  console.log('Testing ID Generation for core entities:');
  for (const entity of Object.keys(ENTITY_CONFIG)) {
    const nextId = await generateNextCode(entity);
    console.log(`  ${entity.padEnd(22)} => ${nextId}`);
  }
  process.exit(0);
}

testIdGen().catch(err => {
  console.error(err);
  process.exit(1);
});
