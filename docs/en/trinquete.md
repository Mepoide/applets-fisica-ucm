# Flashing Brownian ratchet

## What you see

Brownian particles in a periodic sawtooth potential that is switched on and off. The potential exerts no net force at any time (its mean force over a period is zero), and yet the ensemble moves to the right at constant speed. That speed is measured and compared with an exact prediction; a sweep of the off time shows there is an optimal pace.

## Physical model

Overdamped particles in a thermal bath obey the Langevin equation ($D = k_BT/\gamma = 1$, period 1):

$$\dot x = -V'(x)\,\mathbb 1_{\rm on}(t) + \sqrt{2}\,\xi(t),$$

with $V$ of height $V_0$, minimum at $x = 0$ and maximum at $x = a$ (the right barrier is at distance $a$, the left one at $1 - a$). With the potential on, particles gather at the minima. Off, they diffuse freely for $\tau_{\rm off}$, a symmetric Gaussian of variance $2\tau_{\rm off}$. When it is switched on again they fall to the minimum of the period they are in, and since the near barrier is on the right, crossing to the right is more likely than to the left: noise is rectified. Neither the potential alone nor diffusion alone gives a current; it is the combination of noise, asymmetry and out-of-equilibrium driving.

**Prediction.** If the potential stays on long enough to relax and $V_0$ prevents thermal hops meanwhile, each cycle starts from the Boltzmann distribution in a well, $p_{\rm eq}(x_0) \propto e^{-V(x_0)}$, the particle diffuses and ends in the right-hand minimum of its period with the splitting probability (committor) $q(u) = \int_0^u e^{V}/\int_0^1 e^{V}$:

$$\langle\Delta n\rangle = \int dx_0\,p_{\rm eq}(x_0)\int dx\,G_{2\tau_{\rm off}}(x - x_0)\,\big[\lfloor x\rfloor + q(x - \lfloor x\rfloor)\big],\qquad v = \frac{\langle\Delta n\rangle}{\tau_{\rm on} + \tau_{\rm off}}.$$

In the limit $V_0 \gg k_BT$ this reduces to $\langle\Delta n\rangle = \sum_n n\,P\big(x \in (n - 1 + a,\ n + a)\big)$ with $x$ Gaussian around 0. For $V_0$ of a few tens of $k_BT$ the correction is large: particles do not start exactly at the minimum and those landing near the top can fall back.

## Algorithm

Euler–Maruyama with step $\Delta t = 0.1\,[\min(a, 1-a)/V_0]^2$, so that the drift per step is small against the thermal width near the top. Velocity measured as the slope of $\langle x\rangle(t)$ from the second cycle on. The theory is integrated numerically (300 × 1500 points).

## Questions

1. Set $a = 0.5$: what velocity do you measure? And with the potential always on (minimum $\tau_{\rm off}$)? Why does neither situation produce a current?
2. Sweep $\tau_{\rm off}$ and locate the velocity maximum. Explain why there is an optimum using the two characteristic times of the problem: diffusion to the near barrier, $a^2/2D$, and the cycle length.
3. Compare the ideal theory ($V_0 \gg k_BT$) with the finite-$V_0$ one for $V_0 = 5$ and $V_0 = 15$. Which of the two corrected effects weighs more?

## Tests

`tests/nuevos.test.js`: without asymmetry or without switching the theoretical velocity is zero; the committor equals 0, $a$ and 1 at the minimum, the top and the next minimum; the finite-$V_0$ theory tends to the ideal one as $V_0 \to \infty$; the Langevin simulation at $V_0 = 10$ moves at the predicted velocity within 12 %.

## Didactic assessment

The cleanest example of a Brownian motor and of why it does not contradict the second law: the energy is supplied by whoever switches the potential. It connects with molecular motors and with Parrondo's games, its discrete version.

## Changes with respect to the original applet

New experiment, added in 2026 from the proposals to extend the course; there is no original applet to compare with.
