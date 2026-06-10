export class HeliusRelayerClient {
  constructor(url) {
    this.url = url;
  }

  async checkHealth() {
    const res = await fetch(`${this.url}/health`);
    return res.json();
  }

  async relayTransaction(transaction) {
    const res = await fetch(`${this.url}/relay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction }),
    });
    return res.json();
  }
}
