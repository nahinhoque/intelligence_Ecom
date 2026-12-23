import axios from "axios";
import { baseURL } from "./config";

export const fetchProductComparison = async (ids) => {
  const response = await axios.get(baseURL + "/compare", {
    params: { ids: ids.join(",") },
  });
  return response.data.data;
};

export const fetchComparisonSummary = async (ids, lang) => {
  const response = await axios.post(baseURL + "/compare/summary", {
    ids,
    lang,
  });
  return response.data.data;
};
