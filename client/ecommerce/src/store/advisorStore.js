import axios from "axios";
import { create } from "zustand";
import { baseURL } from "../helper/config";

const INITIAL_MESSAGE = {
  role: "assistant",
  content:
    "Hi! I can help you choose an instrument. Tell me your budget, experience level, or the kind of music you enjoy.",
};

const advisorStore = create((set, get) => ({
  messages: [INITIAL_MESSAGE],
  loading: false,
  error: null,

  sendMessage: async (value) => {
    const message = typeof value === "string" ? value.trim() : "";
    if (!message || message.length > 300 || get().loading) {
      return false;
    }

    const history = get()
      .messages.slice(-6)
      .map(({ role, content }) => ({ role, content }));

    set((state) => ({
      messages: [...state.messages, { role: "user", content: message }],
      loading: true,
      error: null,
    }));

    try {
      const response = await axios.post(baseURL + "/ai-advisor", {
        message,
        history,
      });

      if (response?.data?.success !== true) {
        throw new Error(response?.data?.message || "The advisor could not reply.");
      }

      const data = response.data.data;
      set((state) => ({
        messages: [
          ...state.messages,
          {
            role: "assistant",
            content: data?.reply || "I couldn't generate a reply. Please try again.",
            followUp: data?.followUp || "",
            products: Array.isArray(data?.products) ? data.products : [],
          },
        ],
      }));
      return true;
    } catch (error) {
      set({
        error:
          error?.response?.data?.message ||
          error?.message ||
          "The advisor could not reply. Please try again.",
      });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  resetConversation: () =>
    set({ messages: [INITIAL_MESSAGE], loading: false, error: null }),
}));

export default advisorStore;
