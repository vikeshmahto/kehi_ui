// Test script: Simulate HIPAA session expiry
// Run this in browser console to test auto-logout

console.log('🧪 Testing HIPAA auto-logout...');

// Simulate an API call that returns forceLogout
fetch('http://localhost:3001/api/portal/test-endpoint', {
  headers: {
    'Authorization': `Bearer fake-token`,
    'Content-Type': 'application/json'
  }
})
  .then(r => r.json())
  .then(data => console.log('Response:', data))
  .catch(err => {
    console.log('Error caught:', err);
    console.log('If you see "Session Expired" message and are redirected to login, the fix works!');
  });

// Alternative: Manually trigger the logout by modifying localStorage
console.log(`
Alternative test:
1. Open DevTools Console in the Messages page
2. Paste this:

   const error = {
     response: {
       data: {
         error: "Session expired based on HIPAA security policy",
         forceLogout: true
       }
     }
   };
   throw error;

3. You should be immediately redirected to login page
`);
