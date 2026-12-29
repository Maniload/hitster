import { createApp } from "vue";
import App from "./App.vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { routes } from "vue-router/auto-routes";
import "@/style.css";
import { createPinia } from "pinia";

const router = createRouter({
  history: createMemoryHistory("/hitster"),
  routes,
});

router.push("/");

const pinia = createPinia();

createApp(App).use(router).use(pinia).mount("#app");
