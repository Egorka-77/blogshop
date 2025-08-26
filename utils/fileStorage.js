const fs = require('fs').promises;
const path = require('path');

class FileStorage {
  constructor(filename) {
    this.filePath = path.join(__dirname, '../data', filename);
  }

  async read() {
    try {
      const data = await fs.readFile(this.filePath, 'utf8');
      
      // Проверяем, что файл не пустой
      if (!data.trim()) {
        console.warn(`File ${this.filePath} is empty, returning empty array`);
        return [];
      }
      
      try {
        return JSON.parse(data);
      } catch (parseError) {
        console.error(`Error parsing JSON from ${this.filePath}:`, parseError);
        // Если JSON поврежден, возвращаем пустой массив
        return [];
      }
    } catch (error) {
      if (error.code === 'ENOENT') {
        // Файл не существует, создаем его с пустым массивом
        console.log(`File ${this.filePath} not found, creating with empty array`);
        await this.write([]);
        return [];
      }
      console.error(`Error reading file ${this.filePath}:`, error);
      throw error;
    }
  }

  async write(data) {
    try {
      // Создаем директорию data если ее нет
      const dirPath = path.dirname(this.filePath);
      await fs.mkdir(dirPath, { recursive: true });
      
      // Записываем данные с красивым форматированием
      await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error(`Error writing to file ${this.filePath}:`, error);
      throw error;
    }
  }

  async findById(id) {
    const items = await this.read();
    return items.find(item => item.id === id);
  }

  async findByField(field, value) {
    const items = await this.read();
    return items.find(item => item[field] === value);
  }

  async create(item) {
    const items = await this.read();
    const newItem = {
      id: items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1,
      ...item,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    items.push(newItem);
    await this.write(items);
    return newItem;
  }

  async update(id, updates) {
    const items = await this.read();
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    items[index] = { 
      ...items[index], 
      ...updates, 
      updatedAt: new Date().toISOString() 
    };
    await this.write(items);
    return items[index];
  }

  async delete(id) {
    const items = await this.read();
    const filteredItems = items.filter(item => item.id !== id);
    await this.write(filteredItems);
    return true;
  }

  // Вспомогательный метод для отладки
  async getFilePath() {
    return this.filePath;
  }
}

module.exports = FileStorage;