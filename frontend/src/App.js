import React, { useEffect, useState } from 'react';
import { api } from './api';

export default function App(){
  const [products, setProducts] = useState([]);
  useEffect(()=> {
    api.get('/products').then(res=> setProducts(res.data)).catch(console.error);
  }, []);
  return (
    <div style={{padding:20}}>
      <h1>Mini E-Commerce</h1>
      <div style={{display:'flex', gap:20, flexWrap:'wrap'}}>
        {products.map(p => (
          <div key={p.ProductID} style={{border:'1px solid #ddd', padding:10, width:220}}>
            <img src={p.ImageURL || 'https://via.placeholder.com/200'} alt={p.Name} style={{width:'100%', height:140, objectFit:'cover'}}/>
            <h3>{p.Name}</h3>
            <p>{p.Description}</p>
            <b>€{p.Price}</b>
          </div>
        ))}
      </div>
    </div>
  )
}
