import "./content/boot";
import { ViteReactSSG } from "vite-react-ssg";
import { routes } from "./app/routes";
import "./index.css";

export const createRoot = ViteReactSSG({ routes });
