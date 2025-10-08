import React, { useState, useEffect } from 'react';
import axios from 'axios';

const MenuManager = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchMenuItems = async () => {
    try {
      const response = await axios.get('http://localhost:3002/menu');
      setMenuItems(response.data);
    } catch (error) {
      console.error('Error fetching menu items:', error);
    }
  };

  const saveEditedItem = async () => {
    if (!editingItem) return;

    const formData = new FormData();
    formData.append('name', editingItem.name);
    formData.append('price', editingItem.price);
    formData.append('category', editingItem.category);
    if (editingItem.imageFile) {
      formData.append('image', editingItem.imageFile);
    }

    try {
      await axios.put(`http://localhost:3002/menu/${editingItem.id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      fetchMenuItems();
      setEditingItem(null);
    } catch (error) {
      console.error('Error saving edited item:', error);
    }
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://localhost:3002${imagePath}`;
  };

  return (
    <div>
      <h1>Menu Manager</h1>
      {editingItem && (
        <div className="edit-form">
          <h3>Editează Produs</h3>
          <input 
            type="text" 
            value={editingItem.name} 
            onChange={(e) => setEditingItem({...editingItem, name: e.target.value})}
            placeholder="Nume produs"
          />
          <input 
            type="number" 
            value={editingItem.price} 
            onChange={(e) => setEditingItem({...editingItem, price: e.target.value})}
            placeholder="Preț"
          />
          <select 
            value={editingItem.category} 
            onChange={(e) => setEditingItem({...editingItem, category: e.target.value})}
          >
            <option value="mancare">Mâncare</option>
            <option value="bauturi">Băuturi</option>
            <option value="deserturi">Deserturi</option>
          </select>
          <input 
            type="file" 
            accept="image/*"
            onChange={(e) => setEditingItem({...editingItem, imageFile: e.target.files[0]})}
          />
          {editingItem.image && (
            <img 
              src={getImageUrl(editingItem.image)} 
              alt="Preview" 
              style={{width: '100px', height: '100px', objectFit: 'cover'}}
            />
          )}
          <button onClick={saveEditedItem}>Salvează</button>
          <button onClick={() => setEditingItem(null)}>Anulează</button>
        </div>
      )}
      {menuItems.map(item => (
        <div key={item.id} className="menu-item">
          {item.image && (
            <img 
              src={getImageUrl(item.image)} 
              alt={item.name}
              style={{width: '100px', height: '100px', objectFit: 'cover'}}
            />
          )}
          <h3>{item.name}</h3>
          <p>Preț: {item.price} RON</p>
          <p>Categorie: {item.category}</p>
          <button onClick={() => setEditingItem(item)}>Editează</button>
        </div>
      ))}
    </div>
  );
};

export default MenuManager;