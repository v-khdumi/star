// Minimal Institution class for testing
class Institution {  
  static async create(institutionData) {
    console.log('Institution.create called with data:', institutionData);
    return { id: 1, name: institutionData.name };
  }

  static async findById(id) {
    return { id: id, name: 'Test Institution' };
  }

  static async getTypes() {
    return [{ id: 1, name: 'Type 1' }];
  }

  static async getCities() {
    return [{ name: 'Test City' }];
  }

  static async getFoundedYears() {
    return [];
  }

  static async findAll() {
    return [{ id: 1, name: 'Test Institution' }];
  }
}

module.exports = Institution;
