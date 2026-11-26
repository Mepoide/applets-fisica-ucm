# Tunnelling of a wave packet

## What you see

A Gaussian electron wave packet hits a barrier, a double barrier or a superlattice of GaAs/Al_xGa_{1−x}As and splits into a transmitted and a reflected part. The time evolution of $|\psi|^2$ is shown and the transmitted probability is measured and compared with the prediction of the stationary transmission coefficient $T(E)$ of Exercise 3. At the double-barrier resonance, part of the packet is trapped in the well and leaks out slowly.

## Physical model

Time-dependent Schrödinger equation in the effective-mass approximation ($m^* = 0.067m$), discretised on a 1 Å grid:

$$i\hbar\,\dot\psi_j = (V_j + 2t)\psi_j - t(\psi_{j+1} + \psi_{j-1}),\qquad t = \frac{\hbar^2}{2m^*s^2}.$$

The initial packet $\psi(z, 0) \propto e^{-(z - z_0)^2/4\sigma^2 + ik_0z}$ has a Gaussian spectrum of width $\sigma_k = 1/2\sigma$. Each momentum component $k$, of energy $E(k) = 2t(1 - \cos k s)$, is transmitted with probability $T(E)$; since components do not mix,

$$T_{\rm packet} = \int |\phi(k)|^2\,T\big(E(k)\big)\,dk.$$

For the comparison to be exact, $T(E)$ is computed on the same discrete lattice (transfer matrix of `applets/_dc/schrod.js`). At a resonance of width $\Gamma$ the trapped probability decays with lifetime $\hbar/\Gamma$, which can be hundreds of femtoseconds.

## Algorithm

Crank–Nicolson, $(1 + i\Delta t H/2\hbar)\psi^{n+1} = (1 - i\Delta t H/2\hbar)\psi^n$, with $\Delta t = 0.5$ fs and the tridiagonal system solved by the Thomas algorithm (factorised once). It is unitary and unconditionally stable. At both ends a quadratic absorbing potential prevents reflections from the edges. The transmitted probability is measured by integrating in time the flux $J_j = (2t/\hbar)\,\mathrm{Im}(\bar\psi_j^*\bar\psi_{j+1})$ beyond the structure, with the midpoint state of the step, which satisfies the discrete continuity equation exactly; the reflected one, with the flux before it. The geometry scales with $\sigma$ so the packet does not touch the structure at the start.

## Questions

1. With a single barrier, compare the measured transmission with $T(E_0)$ and with the average over the spectrum. When is using only $T(E_0)$ a good approximation?
2. With the double barrier, centre $E_0$ on the resonance and increase $\sigma$. Why does the packet transmission grow? What happens to the time the trapped part takes to leave?
3. Measure on the red curve the lifetime of the resonance and estimate its width $\Gamma = \hbar/\tau$. Compare it with the width of the peak in $T(E)$.

## Tests

`tests/nuevos.test.js`: a free packet is transmitted above 99 %; $R + T = 1$ within $10^{-3}$; the measured transmission agrees with $\int|\phi|^2T\,dk$ within 2 % for a single barrier, a double barrier off resonance and on resonance.

## Didactic assessment

It completes Exercise 3: there resonant tunnelling is a stationary $T(E)$ curve; here it is seen happening, with its delay, and both descriptions are checked to agree. It also introduces a serious numerical integrator and the idea of probability flux.

## Changes with respect to the original applet

New experiment, added in 2026 from the proposals to extend the course; there is no original applet to compare with.
