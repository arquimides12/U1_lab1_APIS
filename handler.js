const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, UpdateCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient();
const ddbDocClient = DynamoDBDocumentClient.from(client);

const ITEMS_TABLE = process.env.ITEMS_TABLE;
const USERS_TABLE = process.env.USERS_TABLE;

exports.handler = async (event) => {
  const method = event.requestContext.http.method;
  const path = event.requestContext.http.path;
  let body;

  try {
    if (path.includes("/items")) {
      body = await handleItems(method, event);
    } else if (path.includes("/users")) {
      body = await handleUsers(method, event);
    } else {
      return { statusCode: 404, body: JSON.stringify({ error: "Ruta no encontrada" }) };
    }

    return {
      statusCode: 200,
      body: JSON.stringify(body),
    };
  } catch (error) {
    console.error(error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Error interno del servidor", details: error.message }),
    };
  }
};

// 🔹 CRUD para ITEMS
async function handleItems(method, event) {
  const tableName = ITEMS_TABLE;

  switch (method) {
    // 🔹 GET → Obtener todos los items
    case "GET":
      const data = await ddbDocClient.send(
        new ScanCommand({ TableName: tableName })
      );
      return data.Items;

    // 🔹 POST → Crear un nuevo item
    case "POST":
      const item = JSON.parse(event.body);
      await ddbDocClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            itemId: item.itemId,
            name: item.name,
            description: item.description,
            price: item.price,
            userId: item.userId,
            email: item.email,
          },
        })
      );
      return { message: "Item creado correctamente." };

    // 🔹 PUT → Actualizar todos los campos de un item existente
    case "PUT":
      const update = JSON.parse(event.body);
      await ddbDocClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { itemId: update.itemId },
          UpdateExpression:
            "set #n = :n, description = :d, price = :p, userId = :u, email = :e",
          ExpressionAttributeNames: { "#n": "name" },
          ExpressionAttributeValues: {
            ":n": update.name,
            ":d": update.description,
            ":p": update.price,
            ":u": update.userId,
            ":e": update.email,
          },
        })
      );
      return { message: "Item actualizado correctamente." };

    // 🔹 PATCH → Actualización parcial de un item
    case "PATCH":
      const partial = JSON.parse(event.body);
      let updateExpr = "set ";
      const attrNames = {};
      const attrValues = {};
      let prefix = "";

      for (let key in partial) {
        if (key !== "itemId") {
          updateExpr += `${prefix}#${key} = :${key}`;
          attrNames[`#${key}`] = key;
          attrValues[`:${key}`] = partial[key];
          prefix = ", ";
        }
      }

      await ddbDocClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { itemId: partial.itemId },
          UpdateExpression: updateExpr,
          ExpressionAttributeNames: attrNames,
          ExpressionAttributeValues: attrValues,
        })
      );
      return { message: "Item actualizado parcialmente." };

    // 🔹 DELETE → Eliminar un item
    case "DELETE":
      const del = JSON.parse(event.body);
      await ddbDocClient.send(
        new DeleteCommand({
          TableName: tableName,
          Key: { itemId: del.itemId },
        })
      );
      return { message: "Item eliminado correctamente." };

    // 🔹 Default → Método no válido
    default:
      return { error: "Método no soportado para /items" };
  }
}


// 🔹 CRUD para USERS
async function handleUsers(method, event) {
  const tableName = USERS_TABLE;

  switch (method) {
    case "GET":
      const data = await ddbDocClient.send(new ScanCommand({ TableName: tableName }));
      return data.Items;

    case "POST":
      const user = JSON.parse(event.body);
      await ddbDocClient.send(
        new PutCommand({
          TableName: tableName,
          Item: { userId: user.userId, name: user.name, email: user.email },
        })
      );
      return { message: "Usuario creado correctamente." };

    case "PUT":
      const update = JSON.parse(event.body);
      await ddbDocClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { userId: update.userId },
          UpdateExpression: "set #n = :n, email = :e",
          ExpressionAttributeNames: { "#n": "name" },
          ExpressionAttributeValues: {
            ":n": update.name,
            ":e": update.email,
          },
        })
      );
      return { message: "Usuario actualizado correctamente." };

    case "PATCH":
      const partial = JSON.parse(event.body);
      let updateExpr = "set ";
      const attrNames = {};
      const attrValues = {};
      let prefix = "";

      for (let key in partial) {
        if (key !== "userId") {
          updateExpr += `${prefix}#${key} = :${key}`;
          attrNames[`#${key}`] = key;
          attrValues[`:${key}`] = partial[key];
          prefix = ", ";
        }
      }

      await ddbDocClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { userId: partial.userId },
          UpdateExpression: updateExpr,
          ExpressionAttributeNames: attrNames,
          ExpressionAttributeValues: attrValues,
        })
      );
      return { message: "Usuario actualizado parcialmente." };

    case "DELETE":
      const del = JSON.parse(event.body);
      await ddbDocClient.send(new DeleteCommand({ TableName: tableName, Key: { userId: del.userId } }));
      return { message: "Usuario eliminado correctamente." };

    default:
      return { error: "Método no soportado para /users" };
  }
}
