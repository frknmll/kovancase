// Script to create sample risk rules for testing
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

async function createSampleRules() {
  const baseUrl = 'http://localhost:3000';
  
  console.log('Creating sample risk rules...\n');
  
  for (const rule of sampleRules) {
    try {
      const response = await fetch(`${baseUrl}/api/rules`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Note: In real usage, you'd need proper session cookies
        },
        body: JSON.stringify(rule)
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Created rule: ${rule.name}`);
      } else {
        const error = await response.text();
        console.log(`❌ Failed to create rule ${rule.name}: ${error}`);
      }
    } catch (error) {
      console.log(`❌ Error creating rule ${rule.name}:`, error.message);
    }
  }
  
  console.log('\nSample rules creation completed!');
  console.log('You can now test the risk score engine by:');
  console.log('1. Creating items with different amounts and priorities');
  console.log('2. Adding tags like "urgent" or "critical"');
  console.log('3. Clicking the "Calculate Risk" button on items');
}

// For browser console usage
if (typeof window !== 'undefined') {
  window.createSampleRules = createSampleRules;
  console.log('Run createSampleRules() in the browser console to create sample rules');
} else {
  // For Node.js usage
  createSampleRules();
}