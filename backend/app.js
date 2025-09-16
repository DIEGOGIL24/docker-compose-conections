require("dotenv").config();
const express = require("express");
const neo4j = require("neo4j-driver");

const app = express();
const PORT = process.env.EXPRESS_PORT || 3000;

// Necesario para leer JSON del body
app.use(express.json());

// Conexión a Neo4j con variables de entorno
const driver = neo4j.driver(
  process.env.NEO4J_URI,
  neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
);

// Helper para convertir Neo4j Integer a Number
const toNative = (v) =>
  v && typeof v.toNumber === "function" ? v.toNumber() : v;

// ----------------------
// ENDPOINTS
// ----------------------

// Ejemplo inicial
app.get("/movies", async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      "MATCH (m:Movie) RETURN m.title AS title LIMIT 10"
    );
    const movies = result.records.map((record) => record.get("title"));
    res.json(movies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// GET /clientes?page=1  -> paginado de 50 en 50
app.get("/clientes", async (req, res) => {
  const session = driver.session();
  try {
    const perPage = 50;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const skipValue = (page - 1) * perPage;

    const countResult = await session.run(
      "MATCH (c:Cliente) RETURN count(c) AS total"
    );
    const total = toNative(countResult.records[0].get("total"));

    const dataResult = await session.run(
      "MATCH (c:Cliente) RETURN c ORDER BY c.id SKIP $skip LIMIT $limit",
      { skip: neo4j.int(skipValue), limit: neo4j.int(perPage) }
    );

    const clientes = dataResult.records.map((r) => {
      const node = r.get("c");
      const props = node.properties || {};
      const parsed = {};
      for (const [k, v] of Object.entries(props)) parsed[k] = toNative(v);
      return parsed;
    });

    res.json({
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
      data: clientes,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// GET /clientes/all -> devuelve todos los clientes sin paginación
app.get("/clientes/all", async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run("MATCH (c:Cliente) RETURN c ORDER BY c.id");
    const clientes = result.records.map((r) => {
      const node = r.get("c");
      const props = node.properties || {};
      const parsed = {};
      for (const [k, v] of Object.entries(props)) parsed[k] = toNative(v);
      return parsed;
    });
    res.json(clientes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// POST /clientes -> crea un cliente nuevo con datos quemados/aleatorios
app.post("/clientes", async (req, res) => {
  const session = driver.session();
  try {
    const nuevoCliente = {
      id: Math.floor(Math.random() * 10000), // id aleatorio
      edad: 30,
      ciudad: "Bogotá",
      ingreso_mensual: 4000000,
      compra_reciente: "Sí",
    };

    const query = `
      MERGE (c:Cliente {id: $id})
      SET c.edad = $edad,
          c.ciudad = $ciudad,
          c.ingreso_mensual = $ingreso_mensual,
          c.compra_reciente = $compra_reciente
      RETURN c
    `;

    const result = await session.run(query, {
      id: neo4j.int(nuevoCliente.id),
      edad: neo4j.int(nuevoCliente.edad),
      ciudad: nuevoCliente.ciudad,
      ingreso_mensual: neo4j.int(nuevoCliente.ingreso_mensual),
      compra_reciente: nuevoCliente.compra_reciente,
    });

    const node = result.records[0].get("c");
    const created = {};
    for (const [k, v] of Object.entries(node.properties))
      created[k] = toNative(v);

    res.status(201).json({ message: "Cliente creado", cliente: created });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ----------------------
// Shutdown ordenado
// ----------------------
async function shutdown() {
  console.log("Cerrando driver Neo4j...");
  await driver.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

