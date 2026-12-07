import axios from "axios";
import { create } from "zustand";
import { baseURL } from "../helper/config";

const productStore = create((set) => {
  let latestProductRequestId = 0;
  let latestRelatedProductsRequestId = 0;

  return {
    // all Products
    totalProducts: null,
    allProducts: null,
    aiSearchLoading: false,
    aiSearchError: null,
    aiSearchIntent: null,
    allProductsRequest: async (
      category_id,
      brand_id,
      remark,
      keyword,
      per_page,
      page_no
    ) => {
      const requestId = ++latestProductRequestId;
      set({
        aiSearchLoading: false,
        aiSearchError: null,
        aiSearchIntent: null,
      });

      try {
        const res = await axios.get(
          baseURL +
            `/all-products/${category_id}/${brand_id}/${remark}/${keyword}/${per_page}/${page_no}`,
          {
            withCredentials: true,
            credentials: "include",
          }
        );
        if (
          requestId === latestProductRequestId &&
          res?.data?.success === true
        ) {
          set({
            allProducts: res?.data?.data?.products,
            totalProducts: res?.data?.data?.totalCount?.[0]?.count || 0,
            aiSearchError: null,
            aiSearchIntent: null,
          });
        }
      } catch (error) {
        console.log(error);
        return false;
      }
    },

    aiProductSearchRequest: async (query, per_page, page_no) => {
      const requestId = ++latestProductRequestId;
      set({
        aiSearchLoading: true,
        aiSearchError: null,
        aiSearchIntent: null,
        allProducts: null,
        totalProducts: null,
      });

      try {
        const res = await axios.post(baseURL + "/ai-product-search", {
          query,
          per_page,
          page_no,
        });

        if (
          requestId === latestProductRequestId &&
          res?.data?.success === true
        ) {
          set({
            allProducts: res?.data?.data?.products || [],
            totalProducts: res?.data?.data?.totalCount?.[0]?.count || 0,
            aiSearchIntent: res?.data?.data?.intent || null,
          });
          return true;
        }

        if (requestId === latestProductRequestId) {
          set({
            allProducts: [],
            totalProducts: 0,
            aiSearchError: res?.data?.message || "AI product search failed.",
          });
        }
        return false;
      } catch (error) {
        if (requestId === latestProductRequestId) {
          set({
            allProducts: [],
            totalProducts: 0,
            aiSearchError:
              error?.response?.data?.message ||
              "AI product search failed. Please try again.",
          });
        }
        return false;
      } finally {
        if (requestId === latestProductRequestId) {
          set({ aiSearchLoading: false });
        }
      }
    },

    // all New Arrival Products
    allNewArrivalProducts: null,
    newArrivalProductsRequest: async (item) => {
      try {
        const res = await axios.get(
          baseURL + `/all-products/0/0/0/0/${item}/1`,
          {
            withCredentials: true,
            credentials: "include",
          }
        );

        if (res?.data?.success === true) {
          set({ allNewArrivalProducts: res?.data?.data?.products });
        }
      } catch (error) {
        console.log(error);
        return false;
      }
    },

    // single-product
    singleProduct: null,
    relatedProducts: [],
    relatedProductsLoading: false,
    relatedProductsError: null,
    relatedProductsRequest: async (id) => {
      const requestId = ++latestRelatedProductsRequestId;
      set({
        relatedProducts: [],
        relatedProductsLoading: true,
        relatedProductsError: null,
      });

      try {
        const res = await axios.get(baseURL + `/related-products/${id}`, {
          withCredentials: true,
          credentials: "include",
        });

        if (requestId !== latestRelatedProductsRequestId) {
          return false;
        }

        if (res?.data?.success === true) {
          const products = res?.data?.data?.products || [];
          set({ relatedProducts: products });
          return products;
        }

        const message = res?.data?.message || "Could not load related products.";
        set({ relatedProductsError: message });
        return false;
      } catch (error) {
        if (requestId === latestRelatedProductsRequestId) {
          set({
            relatedProductsError:
              error?.response?.data?.message ||
              "Could not load related products. Please try again.",
          });
        }
        return false;
      } finally {
        if (requestId === latestRelatedProductsRequestId) {
          set({ relatedProductsLoading: false });
        }
      }
    },
    singleProductsRequest: async (id) => {
      try {
        const res = await axios.get(baseURL + `/single-product/${id}`, {
          withCredentials: true,
          credentials: "include",
        });

        if (res?.data?.success === true) {
          const rawData = res?.data?.data;
          const productData = Array.isArray(rawData)
            ? rawData[0] || null
            : rawData || null;
          set({ singleProduct: productData });
          return productData;
        }
        return false;
      } catch (error) {
        console.log(error);
        return false;
      }
    },
  };
});

export default productStore;