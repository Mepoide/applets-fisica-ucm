# Efecto túnel de un paquete de ondas

## Qué se observa

Un paquete de ondas gaussiano de electrones incide sobre una barrera, una doble barrera o una superred de GaAs/Al_xGa_{1−x}As y se parte en una parte transmitida y otra reflejada. Se ve la evolución en el tiempo de $|\psi|^2$ y se mide la probabilidad transmitida, que se compara con la que predice el coeficiente de transmisión estacionario $T(E)$ del Ejercicio 3. En la resonancia de la doble barrera, parte del paquete queda atrapada en el pozo y escapa poco a poco.

## Modelo físico

Ecuación de Schrödinger dependiente del tiempo en la aproximación de masa efectiva ($m^* = 0.067m$), discretizada en una malla de 1 Å:

$$i\hbar\,\dot\psi_j = (V_j + 2t)\psi_j - t(\psi_{j+1} + \psi_{j-1}),\qquad t = \frac{\hbar^2}{2m^*s^2}.$$

El paquete inicial $\psi(z, 0) \propto e^{-(z - z_0)^2/4\sigma^2 + ik_0z}$ tiene un espectro gaussiano de anchura $\sigma_k = 1/2\sigma$. Cada componente de momento $k$, de energía $E(k) = 2t(1 - \cos k s)$, se transmite con probabilidad $T(E)$; como las componentes no se mezclan,

$$T_{\rm paq} = \int |\phi(k)|^2\,T\big(E(k)\big)\,dk.$$

Para que la comparación sea exacta, $T(E)$ se calcula con la misma red discreta (matriz de transferencia de `applets/_dc/schrod.js`). En la resonancia de anchura $\Gamma$, la probabilidad atrapada decae con tiempo de vida $\hbar/\Gamma$, que puede ser de cientos de femtosegundos.

## Algoritmo

Crank–Nicolson, $(1 + i\Delta t H/2\hbar)\psi^{n+1} = (1 - i\Delta t H/2\hbar)\psi^n$, con $\Delta t = 0.5$ fs y el sistema tridiagonal resuelto por el algoritmo de Thomas (factorizado una sola vez). Es unitario e incondicionalmente estable. En los extremos un potencial absorbente cuadrático evita las reflexiones en los bordes. La probabilidad transmitida se mide integrando en el tiempo el flujo $J_j = (2t/\hbar)\,\mathrm{Im}(\bar\psi_j^*\bar\psi_{j+1})$ tras la estructura, con el estado en el punto medio del paso, que cumple exactamente la ecuación de continuidad discreta; la reflejada, con el flujo antes de ella. La geometría escala con $\sigma$ para que el paquete no toque la estructura al empezar.

## Preguntas

1. Con una barrera simple, compara la transmisión medida con $T(E_0)$ y con la media sobre el espectro. ¿Cuándo es buena aproximación usar solo $T(E_0)$?
2. Con la doble barrera, centra $E_0$ en la resonancia y aumenta $\sigma$. ¿Por qué crece la transmisión del paquete? ¿Qué pasa con el tiempo que tarda en salir lo atrapado?
3. Mide en la curva roja el tiempo de vida de la resonancia y estima su anchura $\Gamma = \hbar/\tau$. Compárala con la anchura del pico en $T(E)$.

## Pruebas

`tests/nuevos.test.js`: un paquete libre se transmite por encima del 99 %; $R + T = 1$ con error menor que $10^{-3}$; la transmisión medida coincide con $\int|\phi|^2T\,dk$ dentro del 2 % para una barrera simple, una doble barrera fuera de resonancia y en resonancia.

## Evaluación didáctica

Completa el Ejercicio 3: allí el efecto túnel resonante es una curva $T(E)$ estacionaria; aquí se ve ocurrir, con su retardo, y se comprueba que ambas descripciones coinciden. Introduce además un integrador numérico serio y la idea de flujo de probabilidad.

## Cambios respecto al applet original

Experimento nuevo, añadido en 2026 a partir de las propuestas de ampliación del curso; no existe applet original con el que comparar.
