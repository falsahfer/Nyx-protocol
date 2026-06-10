export class OctaneClient {
  constructor(url) {
    this.url = url;
  }

  async checkHealth() {
    const res = await fetch(`${this.url}/health`);
    return res.json();
  }

  async estimateTransactionCost(transaction, paymentToken) {
    const res = await fetch(`${this.url}/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction, paymentToken }),
    });
    return res.json();
  }

  async processGaslessTransaction(transaction, feePayment) {
    const res = await fetch(`${this.url}/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction, feePayment }),
    });
    return res.json();
  }
}
