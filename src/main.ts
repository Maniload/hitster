import { createApp } from "vue";
import App from "./App.vue";
import { createRouter, createWebHistory } from "vue-router";
import { routes } from "vue-router/auto-routes";
import "@/style.css";
import { createPinia } from "pinia";

const router = createRouter({
  history: createWebHistory("/hitster"),
  routes,
});

const pinia = createPinia();

createApp(App).use(router).use(pinia).mount("#app");
