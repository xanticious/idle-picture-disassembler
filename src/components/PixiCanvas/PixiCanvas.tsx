import { useEffect, useRef } from 'react';
import { Application, Assets, Sprite } from 'pixi.js';
import styles from './PixiCanvas.module.css';

interface PixiCanvasProps {
  width?: number;
  height?: number;
  backgroundColor?: number;
  imageUrl?: string;
}

export function PixiCanvas({
  width = 800,
  height = 600,
  backgroundColor = 0x0f0f1a,
  imageUrl,
}: PixiCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isMounted = true;
    let pixiApp: Application | null = null;

    (async () => {
      const app = new Application();

      await app.init({
        width,
        height,
        backgroundColor,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio ?? 1,
      });

      if (!isMounted) {
        app.destroy();
        return;
      }

      pixiApp = app;
      container.appendChild(app.canvas);

      if (imageUrl) {
        const texture = await Assets.load(imageUrl);
        if (!isMounted) return;

        const sprite = new Sprite(texture);
        sprite.width = width;
        sprite.height = height;
        app.stage.addChild(sprite);
      }
    })().catch(console.error);

    return () => {
      isMounted = false;

      if (pixiApp) {
        if (pixiApp.canvas.parentNode) {
          pixiApp.canvas.parentNode.removeChild(pixiApp.canvas);
        }
        pixiApp.destroy();
        pixiApp = null;
      }
    };
  }, [width, height, backgroundColor, imageUrl]);

  return <div ref={containerRef} className={styles.container} />;
}
