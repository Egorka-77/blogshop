const axios = require('axios');

class RussianPostAPI {
  constructor() {
    this.baseURL = 'https://otpravka-api.pochta.ru';
  }

  async validatePostalCode(postalCode) {
    try {
      const response = await axios.get(`https://api.postcalc.ru/?f=json&q=${postalCode}`);
      return response.data && response.data.Status === 'OK';
    } catch (error) {
      console.error('Postal code validation error:', error);
      return false;
    }
  }

  async findPostOffices(postalCode) {
    try {
      // Эмуляция API Почты России
      // В реальном проекте здесь был бы вызов реального API
      const mockOffices = [
        { id: 1, address: `Отделение №1, индекс ${postalCode}`, type: 'post-office' },
        { id: 2, address: `Отделение №2, индекс ${postalCode}`, type: 'post-office' },
        { id: 3, address: `Почтомат №1, индекс ${postalCode}`, type: 'postamat' }
      ];
      
      return mockOffices;
    } catch (error) {
      console.error('Post offices fetch error:', error);
      throw new Error('Failed to fetch post offices');
    }
  }
}

module.exports = new RussianPostAPI();
