const http = require('http');

const GATEWAY_URL = 'http://localhost:5000';

function makeRequest(method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, GATEWAY_URL);
    const options = {
      method: method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: responseBody });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🏁 Starting Microservices End-to-End Integration Tests...\n');
  let adminToken = '';
  let parkingCode = 'PK-TEST-' + Math.floor(Math.random() * 10000);
  let entryId = null;

  try {
    // ----------------------------------------------------
    // TEST 1: Register Admin
    // ----------------------------------------------------
    console.log('🧪 Test 1: Registering a new admin user...');
    const regRes = await makeRequest('POST', '/api/auth/register', {}, {
      firstName: 'Integration',
      lastName: 'TestAdmin',
      email: `admin_${Math.floor(Math.random() * 10000)}@xwz.com`,
      password: 'password123',
      role: 'admin'
    });
    
    if (regRes.status !== 201) {
      throw new Error(`Register failed with status ${regRes.status}: ${JSON.stringify(regRes.body)}`);
    }
    console.log('✅ Register successful!\n');

    // ----------------------------------------------------
    // TEST 2: Login
    // ----------------------------------------------------
    console.log('🧪 Test 2: Logging in...');
    const loginRes = await makeRequest('POST', '/api/auth/login', {}, {
      email: regRes.body.data.user.email,
      password: 'password123'
    });

    if (loginRes.status !== 200 || !loginRes.body.data.token) {
      throw new Error(`Login failed with status ${loginRes.status}: ${JSON.stringify(loginRes.body)}`);
    }
    adminToken = loginRes.body.data.token;
    console.log('✅ Login successful! Token received.\n');

    // ----------------------------------------------------
    // TEST 3: Create Parking Lot (Requires Admin)
    // ----------------------------------------------------
    console.log(`🧪 Test 3: Creating parking lot with code ${parkingCode}...`);
    const pCreateRes = await makeRequest('POST', '/api/parkings', {
      'Authorization': `Bearer ${adminToken}`
    }, {
      code: parkingCode,
      name: 'Integration Test Station',
      availableSpaces: 3,
      location: 'Kigali City Center',
      feePerHour: 450.00
    });

    if (pCreateRes.status !== 201) {
      throw new Error(`Create parking failed with status ${pCreateRes.status}: ${JSON.stringify(pCreateRes.body)}`);
    }
    console.log(`✅ Parking lot created! (Available spaces: ${pCreateRes.body.data.available_spaces})\n`);

    // ----------------------------------------------------
    // TEST 4: Register Car Entry (Deducts Space)
    // ----------------------------------------------------
    console.log('🧪 Test 4: Registering car entry (RAC 777 X) at the parking lot...');
    const entryRes = await makeRequest('POST', '/api/car-entries', {
      'Authorization': `Bearer ${adminToken}`
    }, {
      plateNumber: 'RAC 777 X',
      parkingCode: parkingCode
    });

    if (entryRes.status !== 201) {
      throw new Error(`Car entry failed with status ${entryRes.status}: ${JSON.stringify(entryRes.body)}`);
    }
    entryId = entryRes.body.data.id;
    console.log(`✅ Car entry registered successfully! Entry ID: ${entryId}\n`);

    // ----------------------------------------------------
    // TEST 5: Verify Space Decrement
    // ----------------------------------------------------
    console.log('🧪 Test 5: Querying parking service to check space decrement...');
    const pCheckRes = await makeRequest('GET', `/api/parkings/${parkingCode}`, {
      'Authorization': `Bearer ${adminToken}`
    });

    if (pCheckRes.status !== 200) {
      throw new Error(`Get parking failed with status ${pCheckRes.status}: ${JSON.stringify(pCheckRes.body)}`);
    }
    
    const currentSpaces = pCheckRes.body.data.available_spaces;
    console.log(`ℹ️ Current available spaces: ${currentSpaces}`);
    if (currentSpaces !== 2) {
      throw new Error(`Expected available spaces to be 2, but got ${currentSpaces}`);
    }
    console.log('✅ Space decrement verified! (3 spaces -> 2 spaces)\n');

    // ----------------------------------------------------
    // TEST 6: Process Car Exit (Increments Space & Calculates Charge)
    // ----------------------------------------------------
    console.log(`🧪 Test 6: Processing car exit for Entry ID ${entryId}...`);
    const exitRes = await makeRequest('PUT', `/api/car-entries/${entryId}/exit`, {
      'Authorization': `Bearer ${adminToken}`
    });

    if (exitRes.status !== 200) {
      throw new Error(`Car exit failed with status ${exitRes.status}: ${JSON.stringify(exitRes.body)}`);
    }
    console.log('✅ Car exit processed successfully!');
    console.log(`ℹ️ Charged Amount: ${exitRes.body.data.charged_amount} RWF`);
    console.log(`ℹ️ Duration: ${exitRes.body.data.duration_minutes} minutes\n`);

    // ----------------------------------------------------
    // TEST 7: Verify Space Increment
    // ----------------------------------------------------
    console.log('🧪 Test 7: Checking parking space increment after exit...');
    const pCheckRes2 = await makeRequest('GET', `/api/parkings/${parkingCode}`, {
      'Authorization': `Bearer ${adminToken}`
    });

    if (pCheckRes2.status !== 200) {
      throw new Error(`Get parking failed with status ${pCheckRes2.status}: ${JSON.stringify(pCheckRes2.body)}`);
    }

    const currentSpaces2 = pCheckRes2.body.data.available_spaces;
    console.log(`ℹ️ Current available spaces: ${currentSpaces2}`);
    if (currentSpaces2 !== 3) {
      throw new Error(`Expected available spaces to be 3, but got ${currentSpaces2}`);
    }
    console.log('✅ Space increment verified! (2 spaces -> 3 spaces)\n');

    // ----------------------------------------------------
    // TEST 8: Retrieve Reports
    // ----------------------------------------------------
    console.log('🧪 Test 8: Fetching outgoing reports...');
    const todayISO = new Date().toISOString().split('T')[0];
    const reportRes = await makeRequest('GET', `/api/reports/outgoing?startDate=${todayISO}T00:00:00.000Z&endDate=${todayISO}T23:59:59.000Z`, {
      'Authorization': `Bearer ${adminToken}`
    });

    if (reportRes.status !== 200) {
      throw new Error(`Get report failed with status ${reportRes.status}: ${JSON.stringify(reportRes.body)}`);
    }

    console.log(`✅ Outgoing report fetched! Count: ${reportRes.body.data.length}`);
    const foundEntry = reportRes.body.data.find(entry => entry.id === entryId);
    if (!foundEntry) {
      throw new Error(`Exited car with Entry ID ${entryId} not found in the outgoing report`);
    }
    console.log('✅ Integration Test verified successfully in the Outgoing Cars Report!\n');

    console.log('🎉 ALL INTEGRATION TESTS PASSED PERFECTLY! 🚀');
    process.exit(0);

  } catch (err) {
    console.error('❌ Integration Test Failed:', err.message);
    process.exit(1);
  }
}

runTests();
