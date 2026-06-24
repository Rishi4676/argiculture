const payload = { messages: [{ role: 'user', content: 'hello' }] };

const response = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload)
});

console.log('status', response.status);
console.log(await response.text());
