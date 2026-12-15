import elasticClient from "./config/elasticsearch.js";

try {
  await elasticClient.indices.delete({
    index: "products",
  });

  console.log("✅ prodcts index deleted");
} catch (error) {
  console.error(error);
}

// const response = await elasticClient.count({
//   index: "products",
// });

// console.log(response);

// const response = await elasticClient.search({
//   index: "products",
//   query: {
//     match_all: {},
//   },
// });

// console.log(response.hits);