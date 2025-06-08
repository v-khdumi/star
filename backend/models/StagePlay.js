const pool = require('../database/pool');

class StagePlay {
  constructor(data) {
    this.id = data.id;
    this.production_id = data.production_id;
    this.play_date = data.play_date;
    this.play_time = data.play_time;
    this.notes = data.notes;
    this.notes_en = data.notes_en;
    this.hall_id = data.hall_id;
    this.status = data.status; // 'scheduled', 'performed', 'cancelled', 'postponed'
    this.ticket_price = data.ticket_price;
    this.ticket_currency = data.ticket_currency;
    this.available_seats = data.available_seats;
    this.sold_seats = data.sold_seats;
    this.duration_minutes = data.duration_minutes;
    this.intermission_count = data.intermission_count;
    this.special_notes = data.special_notes;
    this.is_premiere = data.is_premiere;
    this.is_matinee = data.is_matinee;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Join fields
    this.production_title = data.production_title;
    this.hall_name = data.hall_name;
    this.institution_name = data.institution_name;
  }

  static async create(stagePlayData) {
    const client = await pool.connect();
    try {
      const query = `
        INSERT INTO __stage_play (
          production_id, play_date, play_time, notes, notes_en, hall_id,
          status, ticket_price, ticket_currency, available_seats, sold_seats,
          duration_minutes, intermission_count, special_notes, is_premiere, is_matinee
        ) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) 
        RETURNING *
      `;
      
      const values = [
        stagePlayData.production_id,
        stagePlayData.play_date,
        stagePlayData.play_time,
        stagePlayData.notes,
        stagePlayData.notes_en,
        stagePlayData.hall_id,
        stagePlayData.status || 'scheduled',
        stagePlayData.ticket_price,
        stagePlayData.ticket_currency || 'RON',
        stagePlayData.available_seats,
        stagePlayData.sold_seats || 0,
        stagePlayData.duration_minutes,
        stagePlayData.intermission_count || 1,
        stagePlayData.special_notes,
        stagePlayData.is_premiere || false,
        stagePlayData.is_matinee || false
      ];
      
      const result = await client.query(query, values);
      return new StagePlay(result.rows[0]);
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const client = await pool.connect();
    try {
      const query = `        SELECT sp.*, p.title as production_title, h.name as hall_name, i.name as institution_name
        FROM __stage_play sp
        LEFT JOIN __production p ON sp.production_id = p.id
        LEFT JOIN __hall h ON sp.hall_id = h.id
        LEFT JOIN __institution i ON h.institution_id = i.id
        WHERE sp.id = $1
      `;
      
      const result = await client.query(query, [id]);
      return result.rows.length > 0 ? new StagePlay(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async findByProductionId(productionId, options = {}) {
    const client = await pool.connect();
    try {
      const { 
        limit = 50, 
        offset = 0, 
        status,
        from_date,
        to_date,
        is_premiere,
        hall_id
      } = options;
      
      let query = `        SELECT sp.*, p.title as production_title, h.name as hall_name, i.name as institution_name
        FROM __stage_play sp
        LEFT JOIN __production p ON sp.production_id = p.id
        LEFT JOIN __hall h ON sp.hall_id = h.id
        LEFT JOIN __institution i ON h.institution_id = i.id
        WHERE sp.production_id = $1
      `;
      
      const values = [productionId];
      
      if (status) {
        values.push(status);
        query += ` AND sp.status = $${values.length}`;
      }
      
      if (from_date) {
        values.push(from_date);
        query += ` AND sp.play_date >= $${values.length}`;
      }
      
      if (to_date) {
        values.push(to_date);
        query += ` AND sp.play_date <= $${values.length}`;
      }
      
      if (is_premiere !== undefined) {
        values.push(is_premiere);
        query += ` AND sp.is_premiere = $${values.length}`;
      }
      
      if (hall_id) {
        values.push(hall_id);
        query += ` AND sp.hall_id = $${values.length}`;
      }
      
      query += ' ORDER BY sp.play_date ASC, sp.play_time ASC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new StagePlay(row));
    } finally {
      client.release();
    }
  }

  static async findAll(options = {}) {
    const client = await pool.connect();
    try {
      const { 
        limit = 50, 
        offset = 0, 
        status,
        from_date,
        to_date,
        is_premiere,
        hall_id,
        production_id,
        search
      } = options;
      
      let query = `        SELECT sp.*, p.title as production_title, h.name as hall_name, i.name as institution_name
        FROM __stage_play sp
        LEFT JOIN __production p ON sp.production_id = p.id
        LEFT JOIN __hall h ON sp.hall_id = h.id
        LEFT JOIN __institution i ON h.institution_id = i.id
        WHERE 1=1
      `;
      
      const values = [];
      
      if (status) {
        values.push(status);
        query += ` AND sp.status = $${values.length}`;
      }
      
      if (from_date) {
        values.push(from_date);
        query += ` AND sp.play_date >= $${values.length}`;
      }
      
      if (to_date) {
        values.push(to_date);
        query += ` AND sp.play_date <= $${values.length}`;
      }
      
      if (is_premiere !== undefined) {
        values.push(is_premiere);
        query += ` AND sp.is_premiere = $${values.length}`;
      }
      
      if (hall_id) {
        values.push(hall_id);
        query += ` AND sp.hall_id = $${values.length}`;
      }
      
      if (production_id) {
        values.push(production_id);
        query += ` AND sp.production_id = $${values.length}`;
      }
      
      if (search) {
        values.push(`%${search}%`);
        query += ` AND (p.title ILIKE $${values.length} OR sp.notes ILIKE $${values.length} OR h.name ILIKE $${values.length})`;
      }
      
      query += ' ORDER BY sp.play_date ASC, sp.play_time ASC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new StagePlay(row));
    } finally {
      client.release();
    }
  }

  static async update(id, stagePlayData) {
    const client = await pool.connect();
    try {
      const setClause = [];
      const values = [];
      
      const updatableFields = [
        'play_date', 'play_time', 'notes', 'notes_en', 'hall_id', 'status',
        'ticket_price', 'ticket_currency', 'available_seats', 'sold_seats',
        'duration_minutes', 'intermission_count', 'special_notes', 
        'is_premiere', 'is_matinee'
      ];
      
      updatableFields.forEach(field => {
        if (stagePlayData[field] !== undefined) {
          values.push(stagePlayData[field]);
          setClause.push(`${field} = $${values.length}`);
        }
      });
      
      if (setClause.length === 0) {
        throw new Error('No fields to update');
      }
      
      values.push(id);
      const query = `
        UPDATE __stage_play 
        SET ${setClause.join(', ')}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `;
      
      const result = await client.query(query, values);
      return result.rows.length > 0 ? new StagePlay(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async delete(id) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __stage_play WHERE id = $1 RETURNING *';
      const result = await client.query(query, [id]);
      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  static async updateStatus(id, status) {
    const client = await pool.connect();
    try {
      const query = `
        UPDATE __stage_play 
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await client.query(query, [status, id]);
      return result.rows.length > 0 ? new StagePlay(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async updateTicketSales(id, soldSeats) {
    const client = await pool.connect();
    try {
      const query = `
        UPDATE __stage_play 
        SET sold_seats = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await client.query(query, [soldSeats, id]);
      return result.rows.length > 0 ? new StagePlay(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async deleteByProductionId(productionId) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __stage_play WHERE production_id = $1 RETURNING *';
      const result = await client.query(query, [productionId]);
      return result.rows.length;
    } finally {
      client.release();
    }
  }

  static async count(options = {}) {
    const client = await pool.connect();
    try {
      const { 
        status,
        from_date,
        to_date,
        is_premiere,
        hall_id,
        production_id 
      } = options;
      
      let query = 'SELECT COUNT(*) FROM __stage_play WHERE 1=1';
      const values = [];
      
      if (status) {
        values.push(status);
        query += ` AND status = $${values.length}`;
      }
      
      if (from_date) {
        values.push(from_date);
        query += ` AND play_date >= $${values.length}`;
      }
      
      if (to_date) {
        values.push(to_date);
        query += ` AND play_date <= $${values.length}`;
      }
      
      if (is_premiere !== undefined) {
        values.push(is_premiere);
        query += ` AND is_premiere = $${values.length}`;
      }
      
      if (hall_id) {
        values.push(hall_id);
        query += ` AND hall_id = $${values.length}`;
      }
      
      if (production_id) {
        values.push(production_id);
        query += ` AND production_id = $${values.length}`;
      }
      
      const result = await client.query(query, values);
      return parseInt(result.rows[0].count);
    } finally {
      client.release();
    }
  }

  static async getUpcomingShows(options = {}) {
    const client = await pool.connect();
    try {
      const { limit = 20, hall_id, production_id } = options;
      
      let query = `        SELECT sp.*, p.title as production_title, h.name as hall_name, i.name as institution_name
        FROM __stage_play sp
        LEFT JOIN __production p ON sp.production_id = p.id
        LEFT JOIN __hall h ON sp.hall_id = h.id
        LEFT JOIN __institution i ON h.institution_id = i.id
        WHERE sp.play_date >= CURRENT_DATE AND sp.status = 'scheduled'
      `;
      
      const values = [];
      
      if (hall_id) {
        values.push(hall_id);
        query += ` AND sp.hall_id = $${values.length}`;
      }
      
      if (production_id) {
        values.push(production_id);
        query += ` AND sp.production_id = $${values.length}`;
      }
      
      query += ' ORDER BY sp.play_date ASC, sp.play_time ASC';
      query += ` LIMIT $${values.length + 1}`;
      values.push(limit);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new StagePlay(row));
    } finally {
      client.release();
    }
  }

  static async getStatistics(options = {}) {
    const client = await pool.connect();
    try {
      const { production_id, hall_id, from_date, to_date } = options;
      
      let query = `
        SELECT 
          COUNT(*) as total_shows,
          COUNT(*) FILTER (WHERE status = 'performed') as performed_shows,
          COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled_shows,
          COUNT(*) FILTER (WHERE is_premiere = true) as premieres,
          AVG(sold_seats) as avg_sold_seats,
          SUM(sold_seats) as total_sold_seats,
          SUM(available_seats) as total_available_seats
        FROM __stage_play
        WHERE 1=1
      `;
      
      const values = [];
      
      if (production_id) {
        values.push(production_id);
        query += ` AND production_id = $${values.length}`;
      }
      
      if (hall_id) {
        values.push(hall_id);
        query += ` AND hall_id = $${values.length}`;
      }
      
      if (from_date) {
        values.push(from_date);
        query += ` AND play_date >= $${values.length}`;
      }
      
      if (to_date) {
        values.push(to_date);
        query += ` AND play_date <= $${values.length}`;
      }
      
      const result = await client.query(query, values);
      return result.rows[0];
    } finally {
      client.release();
    }
  }
}

module.exports = StagePlay;
