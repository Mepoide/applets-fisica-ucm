# Parrondo's games

## What you see

Two losing games of chance that, alternated, win. Thousands of players are simulated with four strategies at once (A only, B only, A or B at random, and the periodic sequence ABB), and the mean gain per round is compared with the exact Markov-chain result.

## Physical model

- **Game A**: a coin that wins with probability $p = \tfrac12 - \varepsilon$. It loses $2\varepsilon$ per round.
- **Game B**: if the capital $C$ is a multiple of 3, a bad coin is used, $p_1 = \tfrac1{10} - \varepsilon$; otherwise a good one, $p_2 = \tfrac34 - \varepsilon$.

Capital modulo 3 is a three-state Markov chain. In B the stationary probability of being on a multiple of 3 is $\pi_0 \approx 0.38 > 1/3$, high enough for the bad coin to dominate and B to lose. The gain per round of any strategy is

$$g = \sum_{i=0}^{2}\pi_i\,(2q_i - 1),$$

with $q_i$ the winning probability in state $i$ and $\pi$ the stationary distribution. For the periodic sequence the product of the transition matrices over one cycle is used and the gain is averaged along it. Playing A or B at random, the effective probabilities are the average of both, the chain spends less time on multiples of 3 and the gain becomes positive: $g_A = -0.0100$, $g_B = -0.0087$, $g_{\rm random} = +0.0157$ for $\varepsilon = 0.005$.

## Algorithm

Direct Monte Carlo: $N$ players per strategy, one coin per player per round. The theory solves the stationary distribution by power iteration.

## Questions

1. With $\varepsilon = 0.005$, check that A and B lose separately and that the random mixture wins. How many rounds are needed to tell the gain apart from zero safely?
2. Compute $\pi_0$ by hand for game B with $\varepsilon = 0$ and check it is larger than $1/3$. Why is that enough for B, which looks favourable, to be fair?
3. Raise $\varepsilon$ until the random mixture stops winning. Does the same happen with ABB? Relate the paradox to the Brownian ratchet: what plays the role of the potential and what the role of noise?

## Tests

`tests/nuevos.test.js`: exact gains of A (−0.0100), B (−0.0087) and random (+0.0157) for $\varepsilon = 0.005$; B is fair at $\varepsilon = 0$; Monte Carlo with 3000 players over 300 rounds agrees with the theory for the four strategies.

## Didactic assessment

A surprising paradox fully understood with a three-state Markov chain. It is the discrete version of the Brownian ratchet, proposed by J. M. R. Parrondo, who took part in this course.

## Changes with respect to the original applet

New experiment, added in 2026 from the proposals to extend the course; there is no original applet to compare with.
