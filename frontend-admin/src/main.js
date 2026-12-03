// file khởi tạo ứng dụng vue 3 cho cổng thủ thư và quản trị viên (cổng 3002)
// nạp bootstrap 5, bootstrap icons, theme quản trị, pinia và vue router rồi gắn lên #app

import { createApp } from "vue";
import { createPinia } from "pinia";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./assets/theme.css";

import App from "./App.vue";
import router from "./router";

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount("#app");
