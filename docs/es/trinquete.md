# Trinquete browniano intermitente

## Qué se observa

Partículas brownianas en un potencial periódico de diente de sierra que se enciende y se apaga. El potencial no ejerce fuerza neta en ningún momento (su fuerza media sobre un periodo es cero) y, sin embargo, el conjunto de partículas avanza hacia la derecha a velocidad constante. Se mide esa velocidad y se compara con una predicción exacta; un barrido del tiempo de apagado muestra que existe un ritmo óptimo.

## Modelo físico

Partículas sobreamortiguadas en un baño térmico obedecen la ecuación de Langevin ($D = k_BT/\gamma = 1$, periodo 1):

$$\dot x = -V'(x)\,\mathbb 1_{\rm on}(t) + \sqrt{2}\,\xi(t),$$

con $V$ de altura $V_0$, mínimo en $x = 0$ y máximo en $x = a$ (la barrera derecha está a distancia $a$, la izquierda a $1 - a$). Con el potencial encendido las partículas se acumulan en los mínimos. Al apagarlo se difunden libremente durante $\tau_{\rm off}$, con una gaussiana de varianza $2\tau_{\rm off}$, simétrica. Al encenderlo de nuevo caen al mínimo del periodo en que se encuentran, y como la barrera cercana está a la derecha, cruzar hacia la derecha es más probable que hacia la izquierda: rectificación del ruido. Ni el potencial solo ni la difusión sola producen corriente; es la combinación de ruido, asimetría y forzado fuera del equilibrio.

**Predicción.** Si el potencial está encendido el tiempo suficiente para relajar y $V_0$ impide saltos térmicos en ese tiempo, cada ciclo empieza con la distribución de Boltzmann en un pozo, $p_{\rm eq}(x_0) \propto e^{-V(x_0)}$, la partícula se difunde y termina en el mínimo derecho de su periodo con la probabilidad de llegada (committor) $q(u) = \int_0^u e^{V}/\int_0^1 e^{V}$:

$$\langle\Delta n\rangle = \int dx_0\,p_{\rm eq}(x_0)\int dx\,G_{2\tau_{\rm off}}(x - x_0)\,\big[\lfloor x\rfloor + q(x - \lfloor x\rfloor)\big],\qquad v = \frac{\langle\Delta n\rangle}{\tau_{\rm on} + \tau_{\rm off}}.$$

En el límite $V_0 \gg k_BT$ se reduce a $\langle\Delta n\rangle = \sum_n n\,P\big(x \in (n - 1 + a,\ n + a)\big)$ con $x$ gaussiana centrada en 0. Con $V_0$ de unas decenas de $k_BT$ la corrección es grande: las partículas no parten del mínimo exacto y las que caen cerca de la cima pueden volver atrás.

## Algoritmo

Euler–Maruyama con paso $\Delta t = 0.1\,[\min(a, 1-a)/V_0]^2$, de modo que la deriva por paso sea pequeña frente a la anchura térmica cerca de la cima. Velocidad medida como pendiente de $\langle x\rangle(t)$ a partir del segundo ciclo. La teoría se integra numéricamente (300 × 1500 puntos).

## Preguntas

1. Pon $a = 0.5$: ¿qué velocidad mides? ¿Y con el potencial siempre encendido ($\tau_{\rm off}$ mínimo)? ¿Por qué ninguna de las dos situaciones produce corriente?
2. Barre $\tau_{\rm off}$ y localiza el máximo de la velocidad. Explica por qué existe un óptimo con los dos tiempos característicos del problema: el de difusión hasta la barrera cercana, $a^2/2D$, y la duración del ciclo.
3. Compara la teoría ideal ($V_0 \gg k_BT$) con la de $V_0$ finito para $V_0 = 5$ y $V_0 = 15$. ¿Cuál de los dos efectos corregidos pesa más?

## Pruebas

`tests/nuevos.test.js`: sin asimetría o sin apagado la velocidad teórica es nula; el committor vale 0, $a$ y 1 en el mínimo, la cima y el mínimo siguiente; la teoría de $V_0$ finito tiende a la ideal cuando $V_0 \to \infty$; la simulación de Langevin con $V_0 = 10$ avanza a la velocidad predicha dentro del 12 %.

## Evaluación didáctica

Es el ejemplo más limpio de motor browniano y de por qué no contradice el segundo principio: la energía la aporta quien enciende y apaga el potencial. Conecta con los motores moleculares y con los juegos de Parrondo, que son su versión discreta.

## Cambios respecto al applet original

Experimento nuevo, añadido en 2026 a partir de las propuestas de ampliación del curso; no existe applet original con el que comparar.
