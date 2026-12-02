//console.log(/^(978|979)[0-9]{10}$/.test("9781111111111"));
// const o = { isbn: "" };

// if (o.isbn) console.log("HIER");
// else console.log("NOT HIER");

const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "t.json");
const content = fs.readFile(filePath, "utf-8", (err, data) => {
  if (err) throw err;

  console.log(data);
});

console.log(Math.ceil(0.01));
console.log(Math.floor(1.5));
