import { PixiCanvas } from './components/PixiCanvas/PixiCanvas';
import { getRandomPicsumUrl } from './utils/picsum';
import styles from './App.module.css';

export default function App() {
  const imageUrl = getRandomPicsumUrl(800, 600);

  return (
    <main className={styles.container}>
      <h1 className={styles.title}>Idle Picture Disassembler</h1>
      <PixiCanvas width={800} height={600} imageUrl={imageUrl} />
    </main>
  );
}
