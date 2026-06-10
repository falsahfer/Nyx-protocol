export class JitoClient {
  constructor(url) {
    this.url = url;
  }

  async checkHealth() {
    const res = await fetch(`${this.url}/health`);
    return res.json();
  }

  async estimateTransactionCost(transaction, tier) {
    const res = await fetch(`${this.url}/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction, tier }),
    });
    return res.json();
  }

  async processMevProtectedTransaction(transaction, options) {
    const res = await fetch(`${this.url}/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction, ...options }),
    });
    return res.json();
  }
}
