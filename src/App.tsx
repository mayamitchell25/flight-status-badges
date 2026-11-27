import { StatusBadge } from "./components/StatusBadge/StatusBadge";
import { STATUS_CONFIG } from "./components/StatusBadge/config";
import styles from "./App.module.css";

export default function App() {
  return (
    <div className={styles.page}>
      <section className={styles.stage}>
        <div className={styles.row}>
          {STATUS_CONFIG.map((c, i) => (
            <StatusBadge key={c.status} status={c.status} staggerIndex={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
