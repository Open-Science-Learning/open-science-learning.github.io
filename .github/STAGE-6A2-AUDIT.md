# Stage 6A.2 native-resolution visual audit

**Decision: certification pending.**

Candidate `1eca91a57429c735e0ece317ef76791c6ff4635c`. Baseline `3efd1bf91c936fa79c4e4cb3409ea51f940c39ba`. Candidate PR #15.

GitHub Actions regression run 48784341443 passed in Chromium, Firefox and WebKit. The screenshot observations below describe static states. The previous revision’s partial audit remains available in the history of this file at commit 85b9675e179f5cee8e9808f3c50e016026aa6998.

The three archives are attached to regression run 48784341443 for the candidate revision. All ZIP members passed CRC verification, each archive SHA-256 matched GitHub metadata, and all in-scope PNGs passed PNG integrity checks. The PNG bytes were extracted verbatim. Individual inspection uses overlapping, unscaled crops across each full page.

| Browser | Artifact | ZIP SHA-256 | Electric Field | First Law |
|---|---:|---|---:|---:|
| Chromium | 16522423963 | `3808f05a1512d3610fbd7b2b1e37c1e4dd5c324bc1d50ec4d6c50ee5d120ad47` | 11 | 25 |
| Firefox | 16523130459 | `694f2360de1dbcf43c9f4bfc1347b7f66570b98ca672242d5bfc765de2e5cee0` | 10 | 25 |
| WebKit | 16523885178 | `a0f56fb23a2fe7f09add2db908fefe287ed4d579ea691ce5f8c8501ecc1b56da` | 10 | 25 |

Verified inventory: 106. Individually inspected: 6. Pass: 6. Qualified pass: 0. Fail: 0. Pending: 100.

First uninspected screenshot: 005 (chromium, `electric-field-reference-desktop.png`).

| ID | Browser | Lab | Viewport | Filename | Native pixels | SHA-256 | Outcome | Observation |
|---|---|---|---|---|---|---|---|---|
| 001 | chromium | Electric Field and Potential | desktop | `electric-field-boundary-desktop.png` | 1440 × 2166 | `f92ff29bfb4df2791c1144cff280174743cdca3433cd7bbcd8df933d719bf8d5` | PASS | White-outlined probe dots are visible between Q1 and Q2 at x=0 on both zero axes. The orange zero guides and 0 V / 0 N/C captions remain clear. The full desktop table distinguishes undefined individual terms from zero net values. |
| 002 | chromium | Electric Field and Potential | mobile | `electric-field-boundary-mobile.png` | 390 × 3295 | `596b2f11650adb65ed6e69f31297ae8e8810c63aeb65e1ba81bedb85be9bd308` | PASS | Both coincident marker pairs leave the orange probe dot visible at zero, and the separate zero-value captions clear the tick labels. The mobile table shows a readable horizontal-scroll hint above the visible voltage column and keeps the cancellation note in the card. |
| 003 | chromium | Electric Field and Potential | desktop | `electric-field-default-desktop.png` | 1440 × 2083 | `1f32355a4f198f58f7345a3a631d4ab3fdc887e962232fdff81c1e4f62bbde88` | PASS | Both zero-axis charge badges align at −0.75 m and +0.75 m. White-edged midpoint probe dots and the 0 V and 159.779 N/C captions remain distinct from the curves and ticks. The table displays both signed source potentials. |
| 004 | chromium | Electric Field and Potential | mobile | `electric-field-default-mobile.png` | 390 × 3186 | `f1fb5a1b6c59eda1657eb47e906ea3e2d2942ec3b5ab77336d665a873c819a71` | PASS | On the default mobile frame the two plots show the same ±0.75 m charge positions. The orange midpoint dots and 0 V / 159.779 N/C captions are readable, and the table explicitly prompts horizontal scrolling above the signed voltage values. |
| 005 | chromium | Electric Field and Potential | desktop | `electric-field-reference-desktop.png` | 1440 × 2083 | `6c050c77edd5feb94ff653250c5634c58c0b63787a0a70bc70ac55e4290a5ad7` | NOT INSPECTED | — |
| 006 | chromium | Electric Field and Potential | mobile | `electric-field-reference-mobile.png` | 390 × 3186 | `cf8cb177263e7887ea407bb01090ec0c5ac01cf9d93f39f318a9cd9ffa250567` | NOT INSPECTED | — |
| 007 | chromium | Electric Field and Potential | desktop | `electric-field-shared-charge-positions-desktop.png` | 1440 × 2083 | `160aef5db16aa0f9d78bb463dc1aa9376c610d427a2f85ce3883a6d1cbada5b9` | NOT INSPECTED | — |
| 008 | chromium | Electric Field and Potential | mobile | `electric-field-shared-charge-positions-mobile.png` | 390 × 3186 | `1a3cf196950c30c7331da646c1c9037f6f85daca1b8a998010e62ac4591265d9` | NOT INSPECTED | — |
| 009 | chromium | Electric Field and Potential | desktop | `electric-field-singularity-desktop.png` | 1440 × 2108 | `c3e96549e9a205c51a6ac7e0e4a408243e32425532034b9fab14b5d706222752` | NOT INSPECTED | — |
| 010 | chromium | Electric Field and Potential | mobile | `electric-field-singularity-mobile.png` | 390 × 3211 | `015fc754c153d6dc258825fd1200df423c24c1365dd8dd2b80a60c9dfc1d2f0a` | NOT INSPECTED | — |
| 011 | chromium | Electric Field and Potential | mobile | `electric-field-touch-charge-positions-mobile.png` | 390 × 3186 | `cf8cb177263e7887ea407bb01090ec0c5ac01cf9d93f39f318a9cd9ffa250567` | NOT INSPECTED | — |
| 012 | chromium | First Law of Thermodynamics | desktop | `first-law-adiabatic-compression-desktop.png` | 1440 × 1466 | `9adaa69d48866a566a742bdf5ed76f6bc960ffb4317f27e5cd306d6c8630783d` | NOT INSPECTED | — |
| 013 | chromium | First Law of Thermodynamics | mobile | `first-law-adiabatic-compression-mobile.png` | 390 × 1897 | `cff562fbfc056084eca64857aa86bf690b65e8ff8bc4c22e4a1d686fae2e304b` | NOT INSPECTED | — |
| 014 | chromium | First Law of Thermodynamics | desktop | `first-law-adiabatic-constrained-desktop.png` | 1440 × 1466 | `7e54b8f37ae784d9a45ec686bebac2e9e06b23af889f9ce75bd6f683b9f40d5a` | PASS | In the constrained 4 L desktop state, Transfer heat and the 50 J field are muted like the heat slider, while Reset and volume controls retain active styling. Q = 0 J, work = −120 J and ΔU = 120 J are legible. The short P–V curve ends near 145 kPa at 4 L. |
| 015 | chromium | First Law of Thermodynamics | mobile | `first-law-adiabatic-constrained-mobile.png` | 390 × 1897 | `b194672a80498b67a36020ed1693fe241c91767b61097bc5259f75be09a6d36e` | PASS | Mobile Adiabatic mode shows muted Transfer heat, 50 J field, and heat slider beside the active Reset button. The second line keeps ΔU: 120 J together. The 4 L endpoint and pressure-axis focus ring are visible. |
| 016 | chromium | First Law of Thermodynamics | desktop | `first-law-boundary-desktop.png` | 1440 × 1466 | `3eda84c1afe4cae8833203854b8ad5898b69d87af04f584cf4b67b0a8a2e52be` | NOT INSPECTED | — |
| 017 | chromium | First Law of Thermodynamics | mobile | `first-law-boundary-mobile.png` | 390 × 1875 | `c6c7a56e3fb48bcba184444a582a0c2a2eb69c2f0d47675f7874feffb1727fdf` | NOT INSPECTED | — |
| 018 | chromium | First Law of Thermodynamics | desktop | `first-law-default-desktop.png` | 1440 × 1466 | `3eda84c1afe4cae8833203854b8ad5898b69d87af04f584cf4b67b0a8a2e52be` | NOT INSPECTED | — |
| 019 | chromium | First Law of Thermodynamics | mobile | `first-law-default-mobile.png` | 390 × 1875 | `c6c7a56e3fb48bcba184444a582a0c2a2eb69c2f0d47675f7874feffb1727fdf` | NOT INSPECTED | — |
| 020 | chromium | First Law of Thermodynamics | desktop | `first-law-isobaric-expansion-desktop.png` | 1440 × 1466 | `7f476eba048d7117e6a7d8205224b38b7f20b9a68101abbe059a3fe2ff76549f` | NOT INSPECTED | — |
| 021 | chromium | First Law of Thermodynamics | mobile | `first-law-isobaric-expansion-mobile.png` | 390 × 1897 | `78139d8a66ad8cbd057cf808535e00706278fc2546772d8050b315f234a047d9` | NOT INSPECTED | — |
| 022 | chromium | First Law of Thermodynamics | desktop | `first-law-isobaric-heat-desktop.png` | 1440 × 1466 | `5cf7fae67711eb20b7ee22e5ba79f59d868fdd9df285e6939104fd0370739107` | NOT INSPECTED | — |
| 023 | chromium | First Law of Thermodynamics | mobile | `first-law-isobaric-heat-mobile.png` | 390 × 1897 | `6e8b9c640591d1a0f5386ef992b0ea93550e1f492ba01eeb6aca3b218456c2cb` | NOT INSPECTED | — |
| 024 | chromium | First Law of Thermodynamics | desktop | `first-law-isochoric-locked-piston-desktop.png` | 1440 × 1466 | `723ec302666abde1318b22b824f9cddfb92871ebb386f554bfbd75a935d8e261` | NOT INSPECTED | — |
| 025 | chromium | First Law of Thermodynamics | mobile | `first-law-isochoric-locked-piston-mobile.png` | 390 × 1875 | `96018694bcdb0a61e72e5897bbb46784056699b00ee2e713d8d6da0cc17aa357` | NOT INSPECTED | — |
| 026 | chromium | First Law of Thermodynamics | desktop | `first-law-isothermal-compression-desktop.png` | 1440 × 1466 | `4ce82387d1c2f2b6eee85b1320cb0773017984976f4b05a63f24b246bc633991` | NOT INSPECTED | — |
| 027 | chromium | First Law of Thermodynamics | mobile | `first-law-isothermal-compression-mobile.png` | 390 × 1897 | `121dfc662bdff028e18d1d156538dfdc57e9e9905119eddafc8f7b63b34a9f4c` | NOT INSPECTED | — |
| 028 | chromium | First Law of Thermodynamics | desktop | `first-law-isothermal-heat-desktop.png` | 1440 × 1466 | `96a370c9531a4ddefe8a9d37c9d8266aad91213c3575c7fa43e603f428eaff9f` | NOT INSPECTED | — |
| 029 | chromium | First Law of Thermodynamics | mobile | `first-law-isothermal-heat-mobile.png` | 390 × 1875 | `75845185eb50293c3ba2f1d2e71098c3e80cb39979e4ef9ea4847205671b04d0` | NOT INSPECTED | — |
| 030 | chromium | First Law of Thermodynamics | desktop | `first-law-pressure-axis-keyboard-desktop.png` | 1440 × 1466 | `0de11a5acf0108f1570bb12c9eb31b7affd6894316e103ebebb610df3ba3ed0c` | NOT INSPECTED | — |
| 031 | chromium | First Law of Thermodynamics | mobile | `first-law-pressure-axis-keyboard-mobile.png` | 390 × 1875 | `7b0a25523c2ac4c7b65e7243a124eda2fe747da1ef73224db77e9f137c2cc3fe` | NOT INSPECTED | — |
| 032 | chromium | First Law of Thermodynamics | desktop | `first-law-reset-and-heat-desktop.png` | 1440 × 1466 | `25487943b7b242d61c46b1d1b4cbac659791afd8bba27fbbdbcbb7fc1719261e` | NOT INSPECTED | — |
| 033 | chromium | First Law of Thermodynamics | mobile | `first-law-reset-and-heat-mobile.png` | 390 × 1875 | `299183bd1d18f9bb1e6ebda17294cb003ad92a5d5ffc8a393d6514c7d5c952f6` | NOT INSPECTED | — |
| 034 | chromium | First Law of Thermodynamics | desktop | `first-law-volume-keyboard-desktop.png` | 1440 × 1466 | `15061084a602096a3613343d3bc077d913a1c425e25944a0123d30eee1b21c2e` | NOT INSPECTED | — |
| 035 | chromium | First Law of Thermodynamics | mobile | `first-law-volume-keyboard-mobile.png` | 390 × 1897 | `ee0ceefa6db037f5c29b31973d4e01a3f81ab4e7b893838e738f75ad0a4a08ae` | NOT INSPECTED | — |
| 036 | chromium | First Law of Thermodynamics | mobile | `first-law-volume-touch-mobile.png` | 390 × 1897 | `2ed1fe15529d066f9ea4c50cba641bc57a59d40e8208b25c88c1aef1c0300dbc` | NOT INSPECTED | — |
| 037 | firefox | Electric Field and Potential | desktop | `electric-field-boundary-desktop.png` | 1440 × 2195 | `2847c063fa006640d8acd11b523ecf14e197165a78295a4cb9c293b132756da8` | NOT INSPECTED | — |
| 038 | firefox | Electric Field and Potential | mobile | `electric-field-boundary-mobile.png` | 390 × 3324 | `f65017827b8fe89cdb563f09ee22def30a398489159d6463e8f6028baea2726c` | NOT INSPECTED | — |
| 039 | firefox | Electric Field and Potential | desktop | `electric-field-default-desktop.png` | 1440 × 2112 | `8b0e3eacc20ac004ca0f05fb8ba19cb5bdf38073a18f9051bb589eaf3ff75419` | NOT INSPECTED | — |
| 040 | firefox | Electric Field and Potential | mobile | `electric-field-default-mobile.png` | 390 × 3215 | `019bb9c5fb8bc33c1546db3b9215e308ca7bbeafa31dacb762ac7cf6cce1feb0` | NOT INSPECTED | — |
| 041 | firefox | Electric Field and Potential | desktop | `electric-field-reference-desktop.png` | 1440 × 2112 | `93789ee3742dab404d513127352022f2ceae2502ea89955803620659ac8d9bc0` | NOT INSPECTED | — |
| 042 | firefox | Electric Field and Potential | mobile | `electric-field-reference-mobile.png` | 390 × 3215 | `f259d569146dd62ba74fcd7d568ac1e848ded9b7b17ed081edf109fabe39fc09` | NOT INSPECTED | — |
| 043 | firefox | Electric Field and Potential | desktop | `electric-field-shared-charge-positions-desktop.png` | 1440 × 2112 | `7d94dedef6936ef4889fcfdeeac2389d6c5773a97bdcad15aec5af06588f8a07` | NOT INSPECTED | — |
| 044 | firefox | Electric Field and Potential | mobile | `electric-field-shared-charge-positions-mobile.png` | 390 × 3215 | `b4dfb90b3c029bcefc8ba44e8b2dca504ea8dbf0665e28822dabb37b48773876` | NOT INSPECTED | — |
| 045 | firefox | Electric Field and Potential | desktop | `electric-field-singularity-desktop.png` | 1440 × 2138 | `42993adf155389e6cf2f72e90221c68765e0b5a3005483d33915e748de53367f` | NOT INSPECTED | — |
| 046 | firefox | Electric Field and Potential | mobile | `electric-field-singularity-mobile.png` | 390 × 3241 | `0da8cbda0b65dd4b5b557ee7b41ad3d170aef5aa5d38adcec48251232d94b28a` | NOT INSPECTED | — |
| 047 | firefox | First Law of Thermodynamics | desktop | `first-law-adiabatic-compression-desktop.png` | 1440 × 1467 | `7e12ef0d7a0a93afb4819f3b2d61f514647d9c4135d0e2f2ff2f1afbcfd972c7` | NOT INSPECTED | — |
| 048 | firefox | First Law of Thermodynamics | mobile | `first-law-adiabatic-compression-mobile.png` | 390 × 1898 | `2c40197dfddbf15872c978a38ce3ca5447bd296f60ff6daf0e76ba6786a883e2` | NOT INSPECTED | — |
| 049 | firefox | First Law of Thermodynamics | desktop | `first-law-adiabatic-constrained-desktop.png` | 1440 × 1467 | `1ce02a04d9f986160ce57c035ddd18a2787f354d0d96129bed34a458db783b86` | NOT INSPECTED | — |
| 050 | firefox | First Law of Thermodynamics | mobile | `first-law-adiabatic-constrained-mobile.png` | 390 × 1898 | `abb4c7749c30be31119c0bb6241ca9316038127bc71f85c89f21fcb960c07344` | NOT INSPECTED | — |
| 051 | firefox | First Law of Thermodynamics | desktop | `first-law-boundary-desktop.png` | 1440 × 1467 | `2fa92caa1301caac2158e1826e39fac7b1c19ae7b8d991f637466e2733a33f75` | NOT INSPECTED | — |
| 052 | firefox | First Law of Thermodynamics | mobile | `first-law-boundary-mobile.png` | 390 × 1876 | `7de91e1b1a9447f29936f9af96d63f6fe578a418ea4f217b658074bf94a873c7` | NOT INSPECTED | — |
| 053 | firefox | First Law of Thermodynamics | desktop | `first-law-default-desktop.png` | 1440 × 1467 | `2fa92caa1301caac2158e1826e39fac7b1c19ae7b8d991f637466e2733a33f75` | NOT INSPECTED | — |
| 054 | firefox | First Law of Thermodynamics | mobile | `first-law-default-mobile.png` | 390 × 1876 | `ba656a24bf4a7ce65ac812be86c30833bc4596be462f1b9015e07625907a3a0d` | NOT INSPECTED | — |
| 055 | firefox | First Law of Thermodynamics | desktop | `first-law-isobaric-expansion-desktop.png` | 1440 × 1467 | `5ce2b1405707ef801332d3b99ebd98f1f1e2ed2bed2a83e0f04080514d28d659` | NOT INSPECTED | — |
| 056 | firefox | First Law of Thermodynamics | mobile | `first-law-isobaric-expansion-mobile.png` | 390 × 1898 | `256bc168122a57a61873ba6a0f1a3e98b892033e4c0ace2488cb427f7a319b4e` | NOT INSPECTED | — |
| 057 | firefox | First Law of Thermodynamics | desktop | `first-law-isobaric-heat-desktop.png` | 1440 × 1467 | `9b13c2f177837855e08db3f940971b225e7bee2846a37925443db942fb066555` | NOT INSPECTED | — |
| 058 | firefox | First Law of Thermodynamics | mobile | `first-law-isobaric-heat-mobile.png` | 390 × 1898 | `ffcc8dbd1cf4235c968b394d4464dbbfb41ecd0ac918995b738ce5015453fb1c` | NOT INSPECTED | — |
| 059 | firefox | First Law of Thermodynamics | desktop | `first-law-isochoric-locked-piston-desktop.png` | 1440 × 1467 | `3b149a30896a2e2d03a171eff20760666f66d057586c942555abef9164e4662a` | NOT INSPECTED | — |
| 060 | firefox | First Law of Thermodynamics | mobile | `first-law-isochoric-locked-piston-mobile.png` | 390 × 1876 | `3d98ccfe7efca209432be8f71c2eb1d7b7e71c5726748b05617418d5c0d7df36` | NOT INSPECTED | — |
| 061 | firefox | First Law of Thermodynamics | desktop | `first-law-isothermal-compression-desktop.png` | 1440 × 1467 | `a36e1b48e3504a0d0410299e9e685741e1f341c0ceaf37d3fe923c51ff0d2450` | NOT INSPECTED | — |
| 062 | firefox | First Law of Thermodynamics | mobile | `first-law-isothermal-compression-mobile.png` | 390 × 1898 | `9b9c956e3f7f7891ca8d049c5f2977d643ec92ad8464a54f9d1c2890bdfad8c0` | NOT INSPECTED | — |
| 063 | firefox | First Law of Thermodynamics | desktop | `first-law-isothermal-heat-desktop.png` | 1440 × 1467 | `0845bd5fa7ae8a153d8ffed3d7df85b58e4d170d9e243bb813387fd4c84abdd2` | NOT INSPECTED | — |
| 064 | firefox | First Law of Thermodynamics | mobile | `first-law-isothermal-heat-mobile.png` | 390 × 1876 | `57deb8111f028d1069cee1d12c52acb55cd708f5534020fa225c3aef42a531af` | NOT INSPECTED | — |
| 065 | firefox | First Law of Thermodynamics | desktop | `first-law-pressure-axis-keyboard-desktop.png` | 1440 × 1467 | `77de51a044d54373857ad009c75f3739c7fffddf66a42221436b1083e7b6e60c` | NOT INSPECTED | — |
| 066 | firefox | First Law of Thermodynamics | mobile | `first-law-pressure-axis-keyboard-mobile.png` | 390 × 1876 | `2ac355be5a7c439f6c8d08279e20ecebf4293c129706da4c5a79c6965a177996` | NOT INSPECTED | — |
| 067 | firefox | First Law of Thermodynamics | desktop | `first-law-reset-and-heat-desktop.png` | 1440 × 1467 | `78cf4449db4deb55a9647de8c6ed7185f50b5ee84636ec3c4e31288a2df2d775` | NOT INSPECTED | — |
| 068 | firefox | First Law of Thermodynamics | mobile | `first-law-reset-and-heat-mobile.png` | 390 × 1876 | `86b8112ff9395624523537741ddba76d5be419fe1f1b27d2165ab2f5a41cce14` | NOT INSPECTED | — |
| 069 | firefox | First Law of Thermodynamics | desktop | `first-law-volume-keyboard-desktop.png` | 1440 × 1467 | `0ac9474f6c1bea9cba40fa6eb1e1ed3be2d60960a660e556475b4e15d1db3a04` | NOT INSPECTED | — |
| 070 | firefox | First Law of Thermodynamics | mobile | `first-law-volume-keyboard-mobile.png` | 390 × 1898 | `1302531ca428d2df2ee087964a4b21840c99ea0859c12542bd55d76196109705` | NOT INSPECTED | — |
| 071 | firefox | First Law of Thermodynamics | mobile | `first-law-volume-touch-mobile.png` | 390 × 1898 | `23a5e45cc5e0c79b4724399c56288fa5836bd3810df37f08951d9a7ee839f03d` | NOT INSPECTED | — |
| 072 | webkit | Electric Field and Potential | desktop | `electric-field-boundary-desktop.png` | 1440 × 2196 | `faaff08b296cd3f53da5d115d370523a6adfe510388d7bf9ff3bc3ce5624bddb` | NOT INSPECTED | — |
| 073 | webkit | Electric Field and Potential | mobile | `electric-field-boundary-mobile.png` | 390 × 3329 | `a8e00a04754d59160f3dd7c9f6c679d165f02e254982c95ff7780fa7e4262bd4` | NOT INSPECTED | — |
| 074 | webkit | Electric Field and Potential | desktop | `electric-field-default-desktop.png` | 1440 × 2113 | `1e1330464db4b788b1280237af34f54bc5a574fc720d08f6d36e05fd574b1802` | NOT INSPECTED | — |
| 075 | webkit | Electric Field and Potential | mobile | `electric-field-default-mobile.png` | 390 × 3220 | `cc917f9dbd7e91f8fbba0ee3711ab8a8f9f47dd107c012cffd6d80a194d4ef22` | NOT INSPECTED | — |
| 076 | webkit | Electric Field and Potential | desktop | `electric-field-reference-desktop.png` | 1440 × 2113 | `ea1111162a84975dfadbf895f4d7c8558e088ed033ac06bda565788d68f437cc` | NOT INSPECTED | — |
| 077 | webkit | Electric Field and Potential | mobile | `electric-field-reference-mobile.png` | 390 × 3220 | `860778589490d239e4e121e35ab14930dd0033589348ecbb15aefffdb4460aff` | NOT INSPECTED | — |
| 078 | webkit | Electric Field and Potential | desktop | `electric-field-shared-charge-positions-desktop.png` | 1440 × 2113 | `e0ee0276d93afdbdc05c04f8a22e8a49c065397eda0fe43f5fc36b72909c52af` | NOT INSPECTED | — |
| 079 | webkit | Electric Field and Potential | mobile | `electric-field-shared-charge-positions-mobile.png` | 390 × 3220 | `682b5929c313536620d0340e6e972e9303f423832f8b4b6e7e47fde1580a6cf4` | NOT INSPECTED | — |
| 080 | webkit | Electric Field and Potential | desktop | `electric-field-singularity-desktop.png` | 1440 × 2138 | `6a88dc2ca62e555bc611b47594b456f67c2bdbffd7d56d895e3011b99336a67a` | NOT INSPECTED | — |
| 081 | webkit | Electric Field and Potential | mobile | `electric-field-singularity-mobile.png` | 390 × 3246 | `f5c6808d9906bf2aa93525cdc166f509199637b9e930509314171d1dd484d9cd` | NOT INSPECTED | — |
| 082 | webkit | First Law of Thermodynamics | desktop | `first-law-adiabatic-compression-desktop.png` | 1440 × 1477 | `ffe711b0a203a56f8f5eb12ab1190114ba539e90e13ff45daafebb73a6d6fdf6` | NOT INSPECTED | — |
| 083 | webkit | First Law of Thermodynamics | mobile | `first-law-adiabatic-compression-mobile.png` | 390 × 1913 | `e406ea4f2e66e3a5761cb5a166dc3f20fec4182fd3b62b4bf348abf7464c70a4` | NOT INSPECTED | — |
| 084 | webkit | First Law of Thermodynamics | desktop | `first-law-adiabatic-constrained-desktop.png` | 1440 × 1477 | `6ecad2fb9bde1ec1f70bf522f1961a65f4a784417b35e593de83e49717b07e59` | NOT INSPECTED | — |
| 085 | webkit | First Law of Thermodynamics | mobile | `first-law-adiabatic-constrained-mobile.png` | 390 × 1913 | `763b8657770fdee5debef13ef29915baaf5c8e44637ee9215ee162b80364bcbd` | NOT INSPECTED | — |
| 086 | webkit | First Law of Thermodynamics | desktop | `first-law-boundary-desktop.png` | 1440 × 1477 | `1235b184adae92727d0f20205d89b4e5b443d13c65b60aaf8e6a2f368c0587b7` | NOT INSPECTED | — |
| 087 | webkit | First Law of Thermodynamics | mobile | `first-law-boundary-mobile.png` | 390 × 1891 | `708db73d04abe489361134f3d9a6e64a31b848d13e9e53553d415fb44c755549` | NOT INSPECTED | — |
| 088 | webkit | First Law of Thermodynamics | desktop | `first-law-default-desktop.png` | 1440 × 1477 | `1235b184adae92727d0f20205d89b4e5b443d13c65b60aaf8e6a2f368c0587b7` | NOT INSPECTED | — |
| 089 | webkit | First Law of Thermodynamics | mobile | `first-law-default-mobile.png` | 390 × 1891 | `708db73d04abe489361134f3d9a6e64a31b848d13e9e53553d415fb44c755549` | NOT INSPECTED | — |
| 090 | webkit | First Law of Thermodynamics | desktop | `first-law-isobaric-expansion-desktop.png` | 1440 × 1477 | `5768598f2fae9c8ea4fe68f9388cbf4c9889e3f5fd3fc91c9803d5a77d85bbba` | NOT INSPECTED | — |
| 091 | webkit | First Law of Thermodynamics | mobile | `first-law-isobaric-expansion-mobile.png` | 390 × 1913 | `df57f9e66e476d950c7fdce6059b8d666bf0386d76dfb0c43951e5a75f561752` | NOT INSPECTED | — |
| 092 | webkit | First Law of Thermodynamics | desktop | `first-law-isobaric-heat-desktop.png` | 1440 × 1477 | `47d6b62a757dbc584f283640eaff81497d0f3f3218f0e9f674f929af3b53b890` | NOT INSPECTED | — |
| 093 | webkit | First Law of Thermodynamics | mobile | `first-law-isobaric-heat-mobile.png` | 390 × 1913 | `faee36db452d41a86ba2395667b3a28f89b81c42c53fcf6788d05bceb1abbe2e` | NOT INSPECTED | — |
| 094 | webkit | First Law of Thermodynamics | desktop | `first-law-isochoric-locked-piston-desktop.png` | 1440 × 1477 | `23eeb395b22ea310cd917efa3a67e81a716d3e67e83b345ce99b503ac0c333ec` | NOT INSPECTED | — |
| 095 | webkit | First Law of Thermodynamics | mobile | `first-law-isochoric-locked-piston-mobile.png` | 390 × 1891 | `625bbbc53c9d9bfbe84ee4e408ef105fa7a230fe693cda3b76b9695793dd52f2` | NOT INSPECTED | — |
| 096 | webkit | First Law of Thermodynamics | desktop | `first-law-isothermal-compression-desktop.png` | 1440 × 1477 | `cf42fdf34ca804c21419d9be18a050a981551a3bdaff7990a3e51029e6132ab0` | NOT INSPECTED | — |
| 097 | webkit | First Law of Thermodynamics | mobile | `first-law-isothermal-compression-mobile.png` | 390 × 1913 | `4d45a848c85cd24a4273bf80f64029394823c84e14bbfec6e4f04b025a52ed2c` | NOT INSPECTED | — |
| 098 | webkit | First Law of Thermodynamics | desktop | `first-law-isothermal-heat-desktop.png` | 1440 × 1477 | `e86b697f97bcd68dfa740669de0e3a079ce738570b99ffc2a6e426d8f26c978b` | NOT INSPECTED | — |
| 099 | webkit | First Law of Thermodynamics | mobile | `first-law-isothermal-heat-mobile.png` | 390 × 1891 | `6c3e3d9c19ec5662fe5ff536587471b095c4b633ba7ea1dc04aa626332cec6a2` | NOT INSPECTED | — |
| 100 | webkit | First Law of Thermodynamics | desktop | `first-law-pressure-axis-keyboard-desktop.png` | 1440 × 1477 | `3cf5a91f74bba7f5b317ffbaa7da4a3e661137663cd02c86998a89b79523f9a4` | NOT INSPECTED | — |
| 101 | webkit | First Law of Thermodynamics | mobile | `first-law-pressure-axis-keyboard-mobile.png` | 390 × 1891 | `f926d9e7b89ee5eecb86882496df5da91bba1c274b69b78a8c2bbc78c741c97b` | NOT INSPECTED | — |
| 102 | webkit | First Law of Thermodynamics | desktop | `first-law-reset-and-heat-desktop.png` | 1440 × 1477 | `c0d2a145d81df8dec1a446ac790bc5b3bb2876814a9e2fc04591d2fd4b4cf0a4` | NOT INSPECTED | — |
| 103 | webkit | First Law of Thermodynamics | mobile | `first-law-reset-and-heat-mobile.png` | 390 × 1891 | `8a4907498f596606d2916f76d3a83c56a9a5767de5b2125b6b29df2349af6508` | NOT INSPECTED | — |
| 104 | webkit | First Law of Thermodynamics | desktop | `first-law-volume-keyboard-desktop.png` | 1440 × 1477 | `f2300b716fc9e2f57d640b735f494006c2fdaafc66805dcd55cd6bec58436cc8` | NOT INSPECTED | — |
| 105 | webkit | First Law of Thermodynamics | mobile | `first-law-volume-keyboard-mobile.png` | 390 × 1913 | `8d61a9ee1ebe2810356d2a3663b26c6fe0da2e2314fb0368dc89e1ebf03209fc` | NOT INSPECTED | — |
| 106 | webkit | First Law of Thermodynamics | mobile | `first-law-volume-touch-mobile.png` | 390 × 1913 | `13178cdee70c9862af53911f305f4c6d196a6b60a46171eb8d87f67a75e1bbf4` | NOT INSPECTED | — |
