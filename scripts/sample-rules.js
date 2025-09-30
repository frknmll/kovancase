// Sample risk rules to seed the database
const sampleRules = [
  {
    name: "High Amount Risk",
    description: "Items with amount >= 10000 get high risk score",
    condition: {
      field: "amount",
      operator: "gte",
      value: 10000
    },
    score: 25,
    active: true
  },
  {
    name: "Medium Amount Risk", 
    description: "Items with amount >= 5000 get medium risk score",
    condition: {
      field: "amount",
      operator: "gte",
      value: 5000
    },
    score: 15,
    active: true
  },
  {
    name: "High Priority Risk",
    description: "Items with HIGH priority get additional risk score",
    condition: {
      field: "priority",
      operator: "eq",
      value: "HIGH"
    },
    score: 20,
    active: true
  },
  {
    name: "Urgent Tag Risk",
    description: "Items containing 'urgent' tag get risk score",
    condition: {
      field: "tags",
      operator: "contains",
      value: "urgent"
    },
    score: 15,
    active: true
  },
  {
    name: "Critical Tag Risk",
    description: "Items containing 'critical' tag get high risk score",
    condition: {
      field: "tags",
      operator: "contains", 
      value: "critical"
    },
    score: 30,
    active: true
  }
];

async function main() {
  try {
    console.log('Sample rules ready for testing:');
    
    sampleRules.forEach((rule, index) => {
      console.log(`\n${index + 1}. ${rule.name}`);
      console.log(`   Description: ${rule.description}`);
      console.log(`   Condition: ${rule.condition.field} ${rule.condition.operator} ${rule.condition.value}`);
      console.log(`   Score: ${rule.score}`);
    });

    console.log('\nTo create these rules, make POST requests to /api/rules with the above data.');
    console.log('Example using fetch:');
    console.log(`
fetch('/api/rules', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(${JSON.stringify(sampleRules[0], null, 2)})
});`);
    
  } catch (error) {
    console.error('Error:', error);
  }
}

main();