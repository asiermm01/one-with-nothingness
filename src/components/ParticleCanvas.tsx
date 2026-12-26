"use client";

import { useEffect, useRef, useState } from "react";
import stillImage from "./imagen-fija.webp";
import { createParticleEngine } from "@/lib/rendering/particle-engine";
import type {
  InteractionFrame,
  ParticleCanvasHandle,
  UserSettings,
} from "@/lib/interaction/types";

interface ParticleCanvasProps {
  interactionRef: { current: InteractionFrame };
  settingsRef: { current: UserSettings };
  onReady: (handle: ParticleCanvasHandle) => void;
  onError: (message: string) => void;
  onFeedback: (message: string) => void;
}

// Este puente monta p5 fuera del render de React y entrega sus controles al padre.
export default function ParticleCanvas({
  interactionRef,
  settingsRef,
  onReady,
  onError,
  onFeedback,
}: ParticleCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  // Sin WebGL no hay partículas: queda una imagen fija de la pieza.
  const [failed, setFailed] = useState(false);
  // La instancia del motor conserva un callback estable, pero llama siempre a
  // las versiones más recientes de las funciones recibidas como props.
  const callbacksRef = useRef({ onReady, onError, onFeedback });
  callbacksRef.current = { onReady, onError, onFeedback };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let disposed = false;
    let disposeEngine: (() => void) | null = null;

    // La carga es asíncrona: si el componente se desmonta antes de terminar,
    // hay que liberar igualmente el motor que acaba de crearse.
    void createParticleEngine({
      container,
      interactionRef,
      settingsRef,
      onReady: (handle) => callbacksRef.current.onReady(handle),
      onFeedback: (message) => callbacksRef.current.onFeedback(message),
    })
      .then((cleanup) => {
        if (disposed) {
          cleanup();
          return;
        }
        disposeEngine = cleanup;
      })
      .catch((error: unknown) => {
        console.error("The visual engine failed to start.", error);
        if (disposed) return;
        setFailed(true);
        callbacksRef.current.onError("Sin aceleración gráfica. Esta es una imagen fija de la pieza.");
      });

    return () => {
      disposed = true;
      disposeEngine?.();
    };
  }, [interactionRef, settingsRef]);

  return (
    <>
      <div aria-hidden="true" className="particle-canvas" ref={mountRef} />
      {failed && (
        <img
          alt="Campo de partículas violeta con una red de líneas trazada entre las estrellas"
          className="particle-still"
          src={stillImage.src}
        />
      )}
    </>
  );
}
