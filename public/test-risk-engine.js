/*
Risk Score Engine Test Functions
Copy and paste these into browser console to test the risk score functionality
*/

// Create sample rules for testing
async function createSampleRules() {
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

  console.log('Creating sample risk rules...');
  
  for (const rule of sampleRules) {
    try {
      const response = await fetch('/api/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(rule)
      });
      
      if (response.ok) {
        console.log(`✅ Created rule: ${rule.name}`);
      } else {
        const error = await response.text();
        console.log(`❌ Failed to create rule ${rule.name}: ${error}`);
      }
    } catch (error) {
      console.log(`❌ Error creating rule ${rule.name}:`, error.message);
    }
  }
  
  console.log('Sample rules creation completed!');
}

// Test risk calculation for a specific item ID
async function testRiskCalculation(itemId) {
  try {
    console.log(`Testing risk calculation for item: ${itemId}`);
    
    const response = await fetch(`/api/score/${itemId}`, {
      method: 'POST',
      credentials: 'include'
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Risk calculation result:', result);
      return result;
    } else {
      const error = await response.text();
      console.log(`❌ Risk calculation failed: ${error}`);
    }
  } catch (error) {
    console.log('❌ Error calculating risk:', error.message);
  }
}

// Get all current rules
async function getRules() {
  try {
    const response = await fetch('/api/rules', {
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('Current rules:', data.rules);
      return data.rules;
    } else {
      console.log('Failed to fetch rules');
    }
  } catch (error) {
    console.log('Error fetching rules:', error.message);
  }
}

// Get all items
async function getItems() {
  try {
    const response = await fetch('/api/items', {
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('Current items:', data);
      return data;
    } else {
      console.log('Failed to fetch items');
    }
  } catch (error) {
    console.log('Error fetching items:', error.message);
  }
}

// Test complete workflow
async function testRiskEngineWorkflow() {
  console.log('🧪 Testing Risk Score Engine Workflow');
  console.log('=====================================');
  
  console.log('\n1. Creating sample rules...');
  await createSampleRules();
  
  console.log('\n2. Getting current rules...');
  await getRules();
  
  console.log('\n3. Getting current items...');
  const items = await getItems();
  
  if (items && items.length > 0) {
    console.log('\n4. Testing risk calculation on first item...');
    await testRiskCalculation(items[0].id);
  } else {
    console.log('\n4. No items found. Create some items first!');
  }
  
  console.log('\n✅ Risk engine workflow test completed!');
}

console.log('Risk Score Engine Test Functions Loaded!');
console.log('Available functions:');
console.log('- createSampleRules()');
console.log('- testRiskCalculation(itemId)');
console.log('- getRules()');
console.log('- getItems()');
console.log('- testRiskEngineWorkflow()');
console.log('');
console.log('Run testRiskEngineWorkflow() to test everything!');