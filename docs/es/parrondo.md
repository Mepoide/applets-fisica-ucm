# Juegos de Parrondo

## Qué se observa

Dos juegos de azar perdedores que, alternados, ganan. Se simulan miles de jugadores con cuatro estrategias a la vez (solo A, solo B, A o B al azar, y la secuencia periódica ABB) y se compara la ganancia media por ronda con el cálculo exacto por cadenas de Markov.

## Modelo físico

- **Juego A**: una moneda que gana con probabilidad $p = \tfrac12 - \varepsilon$. Pierde $2\varepsilon$ por ronda.
- **Juego B**: si el capital $C$ es múltiplo de 3 se usa una moneda mala, $p_1 = \tfrac1{10} - \varepsilon$; si no, una buena, $p_2 = \tfrac34 - \varepsilon$.

El capital módulo 3 es una cadena de Markov de tres estados. En B, la probabilidad estacionaria de estar en un múltiplo de 3 es $\pi_0 \approx 0.38 > 1/3$, lo bastante alta para que la moneda mala domine y B pierda. La ganancia por ronda de cualquier estrategia es

$$g = \sum_{i=0}^{2}\pi_i\,(2q_i - 1),$$

con $q_i$ la probabilidad de ganar en el estado $i$ y $\pi$ la distribución estacionaria. Para la secuencia periódica se usa el producto de las matrices de transición de un ciclo y se promedia la ganancia a lo largo de él. Jugando A o B al azar, las probabilidades efectivas son la media de las dos, la cadena pasa menos tiempo en los múltiplos de 3 y la ganancia se hace positiva: $g_A = -0.0100$, $g_B = -0.0087$, $g_{\rm azar} = +0.0157$ para $\varepsilon = 0.005$.

## Algoritmo

Monte Carlo directo: $N$ jugadores por estrategia, cada ronda una moneda por jugador. La teoría resuelve la distribución estacionaria por iteración de potencias.

## Preguntas

1. Con $\varepsilon = 0.005$, comprueba que A y B pierden por separado y que la mezcla al azar gana. ¿Cuántas rondas hacen falta para distinguir con seguridad la ganancia de cero?
2. Calcula a mano $\pi_0$ para el juego B con $\varepsilon = 0$ y comprueba que es mayor que $1/3$. ¿Por qué eso basta para que B, que parece favorable, sea justo?
3. Sube $\varepsilon$ hasta que la mezcla al azar deje de ganar. ¿Ocurre lo mismo con ABB? Relaciona la paradoja con el trinquete browniano: ¿qué hace el papel del potencial y qué el del ruido?

## Pruebas

`tests/nuevos.test.js`: ganancias exactas de A (−0.0100), B (−0.0087) y azar (+0.0157) para $\varepsilon = 0.005$; B es justo con $\varepsilon = 0$; el Monte Carlo de 3000 jugadores durante 300 rondas coincide con la teoría en las cuatro estrategias.

## Evaluación didáctica

Una paradoja sorprendente que se entiende del todo con una cadena de Markov de tres estados. Es la versión discreta del trinquete browniano, propuesta por J. M. R. Parrondo, que participó en este curso.

## Cambios respecto al applet original

Experimento nuevo, añadido en 2026 a partir de las propuestas de ampliación del curso; no existe applet original con el que comparar.
