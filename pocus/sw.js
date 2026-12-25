/* eslint-disable no-restricted-globals */
/**
 * ICU 超声助手 PWA 离线缓存服务脚本（构建时自动生成）
 * 缓存版本：icupocus-pwa-v6.3.0-46b74a303b
 * 核心策略：
 *  1. install 阶段秒速预缓存 App Shell（HTML/JS/CSS/图标/11张写实解剖图）；
 *  2. 导航请求采用 Network-First（带 3.2s 弱网超时熔断，秒回本地缓存）；
 *  3. 超声图片/视频采用 Cache-First + 自动按需落盘，并原生支持 MP4 Range (206) 分片请求；
 *  4. 支持页面通过 postMessage({ type: 'CACHE_ALL_MEDIA' }) 一键全量离线缓存全部 419 份影像与视频。
 */
const CACHE_PREFIX = 'icupocus-pwa-';
const CACHE_NAME = "icupocus-pwa-v6.3.0-46b74a303b";
const SHELL_PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/index-CebzKRdn.js",
  "./assets/index-CovqoMAX.css",
  "./assets/official-account-qr-B9XUR0YP.png",
  "./assets/official-wechat-qr-CGNWvuZ8.jpg",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./media/anatomy/anat-abdomen-fast.webp",
  "./media/anatomy/anat-arm-piv.webp",
  "./media/anatomy/anat-cardiac-apical.webp",
  "./media/anatomy/anat-cardiac-parasternal.webp",
  "./media/anatomy/anat-groin-popliteal.webp",
  "./media/anatomy/anat-kidney-bladder.webp",
  "./media/anatomy/anat-lumbar-spine.webp",
  "./media/anatomy/anat-lung-zones.webp",
  "./media/anatomy/anat-neck-airway.webp",
  "./media/anatomy/anat-onsd-gastric.webp",
  "./media/anatomy/anat-radial-wrist.webp",
  "./media/anatomy/anat-rlq-appendix.webp",
  "./media/anatomy/anat-soft-tissue-thigh.webp",
  "./media/anatomy/anat-subcostal-ivc.webp",
  "./media/anatomy/anat-tcd-brain.webp"
];
const FULL_MEDIA_URLS = [
  "./media/clips/a2c-apical-aneurysm-clip.mp4",
  "./media/clips/a2c-dcm-clip.mp4",
  "./media/clips/a2c-inferior-aneurysm-clip.mp4",
  "./media/clips/a2c-lv-sec-smoke-clip.mp4",
  "./media/clips/a2c-normal-clip.mp4",
  "./media/clips/a3c-ar-color-clip.mp4",
  "./media/clips/a3c-dcm-clip.mp4",
  "./media/clips/a3c-endocarditis-clip.mp4",
  "./media/clips/a3c-hocm-sam-clip.mp4",
  "./media/clips/a4c-apical-hcm-clip.mp4",
  "./media/clips/a4c-apical-hcm-color-clip.mp4",
  "./media/clips/a4c-apical-hcm-spade-clip.mp4",
  "./media/clips/a4c-apical-thrombus-clip.mp4",
  "./media/clips/a4c-constrictive-peri-clip.mp4",
  "./media/clips/a4c-contrast-r2l-shunt-clip.mp4",
  "./media/clips/a4c-la-myxoma-clip.mp4",
  "./media/clips/a4c-lv-sec-smoke-clip.mp4",
  "./media/clips/a4c-mr-color-clip.mp4",
  "./media/clips/a4c-normal-clip.mp4",
  "./media/clips/a4c-pap-rupture-mr-clip.mp4",
  "./media/clips/a4c-pe-uotw-clip.mp4",
  "./media/clips/a4c-pfo-bubble-clip.mp4",
  "./media/clips/a4c-restrictive-clip.mp4",
  "./media/clips/a4c-rvstrain-clip.mp4",
  "./media/clips/a4c-severe-hcm-clip.mp4",
  "./media/clips/a4c-takotsubo-clip.mp4",
  "./media/clips/a4c-takotsubo-recovery-clip.mp4",
  "./media/clips/a4c-tr-color-clip.mp4",
  "./media/clips/a4c-tv-stenosis-pacer-clip.mp4",
  "./media/clips/a5c-ar-color-clip.mp4",
  "./media/clips/a5c-severe-as-ar-clip.mp4",
  "./media/clips/aaa-dissection-color-clip.mp4",
  "./media/clips/aaa-dissection-flap-clip.mp4",
  "./media/clips/bladder-jet-clip.mp4",
  "./media/clips/bladder-trauma-clip.mp4",
  "./media/clips/diaphragm-uotw-clip.mp4",
  "./media/clips/dvt-pop-valve-clip.mp4",
  "./media/clips/gastric-full-uotw-clip.mp4",
  "./media/clips/gb-normal-clip.mp4",
  "./media/clips/ivc-constrictive-dilated-clip.mp4",
  "./media/clips/ivc-myocarditis-plethora-clip.mp4",
  "./media/clips/ivc-normal-clip.mp4",
  "./media/clips/ivc-plethoric-clip.mp4",
  "./media/clips/kidney-scan-clip.mp4",
  "./media/clips/lung-myocarditis-blines-clip.mp4",
  "./media/clips/lung-plaps-fibrin-clip.mp4",
  "./media/clips/lung-plaps-pneumo-ab-clip.mp4",
  "./media/clips/lung-pleural-clip.mp4",
  "./media/clips/lung-ptx-uotw-clip.mp4",
  "./media/clips/lus-scan-clip.mp4",
  "./media/clips/morison-trauma-clip.mp4",
  "./media/clips/plaps-consol-clip.mp4",
  "./media/clips/plax-ar-color-clip.mp4",
  "./media/clips/plax-as-ar-color-clip.mp4",
  "./media/clips/plax-dissection-clip.mp4",
  "./media/clips/plax-effusion-clip.mp4",
  "./media/clips/plax-endocarditis-clip.mp4",
  "./media/clips/plax-flail-mr-color-clip.mp4",
  "./media/clips/plax-flail-mv-clip.mp4",
  "./media/clips/plax-hcm-diastolic-clip.mp4",
  "./media/clips/plax-mech-mv-clip.mp4",
  "./media/clips/plax-ms-hockey-clip.mp4",
  "./media/clips/plax-myocarditis-uotw7-clip.mp4",
  "./media/clips/plax-normal-clip.mp4",
  "./media/clips/plax-pleuroperi-clip.mp4",
  "./media/clips/plax-pvl-aortic-color-clip.mp4",
  "./media/clips/plax-pvl-mitral-color-clip.mp4",
  "./media/clips/plax-restrictive-clip.mp4",
  "./media/clips/plax-severe-as-clip.mp4",
  "./media/clips/psax-apex-normal-clip.mp4",
  "./media/clips/psax-ar-color-clip.mp4",
  "./media/clips/psax-as-severe-clip.mp4",
  "./media/clips/psax-av-veg-clip.mp4",
  "./media/clips/psax-bav-2d-clip.mp4",
  "./media/clips/psax-dsign-clip.mp4",
  "./media/clips/psax-effusion-clip.mp4",
  "./media/clips/psax-mi-vsr-2d-clip.mp4",
  "./media/clips/psax-mi-vsr-color-clip.mp4",
  "./media/clips/psax-normal-clip.mp4",
  "./media/clips/psax-pap-real-clip.mp4",
  "./media/clips/psax-pap-rupture-clip.mp4",
  "./media/clips/psax-restrictive-clip.mp4",
  "./media/clips/psax-tr-color-clip.mp4",
  "./media/clips/sc4c-asd-type2-clip.mp4",
  "./media/clips/sc4c-cardiac-arrest-cpr-clip.mp4",
  "./media/clips/sc4c-collapse-clip.mp4",
  "./media/clips/sc4c-mi-vsr-clip.mp4",
  "./media/clips/sc4c-normal-clip.mp4",
  "./media/clips/sc4c-ra-myxoma-clip.mp4",
  "./media/clips/sc4c-tamponade-clip.mp4",
  "./media/clips/sc4c-tamponade-echo-clip.mp4",
  "./media/clips/sc4c-tr-color-clip.mp4",
  "./media/clips/soft-rectus-hematoma-clip.mp4",
  "./media/clips/ssn-arch-color-clip.mp4",
  "./media/clips/ssn-arch-normal-clip.mp4",
  "./media/clips/ssn-dissection-flap-clip.mp4",
  "./media/clips/ssn-typea-dissection-clip.mp4",
  "./media/clips/vexus-hv-reversal-clip.mp4",
  "./media/images/a3c-as-cw-img.webp",
  "./media/images/a3c-as-lvoto-cw-img.webp",
  "./media/images/a4c-constrictive-mv-pw-img.webp",
  "./media/images/a4c-diastolic-img.webp",
  "./media/images/a4c-lv-apical-thrombus-img.webp",
  "./media/images/a4c-lv-giant-thrombus-img.webp",
  "./media/images/a4c-mech-mv-cw-img.webp",
  "./media/images/a4c-myxoma-ms-doppler-img.webp",
  "./media/images/a4c-normal-img.webp",
  "./media/images/a4c-restrict-ea-pw.webp",
  "./media/images/a4c-restrictive-pw-img.webp",
  "./media/images/a4c-restrictive-tdi-img.webp",
  "./media/images/a4c-rv-tdi-sprime-low-img.webp",
  "./media/images/a4c-simpson-lvef-img.webp",
  "./media/images/a4c-simpson-lvef2-img.webp",
  "./media/images/a4c-tamponade-resp-img.webp",
  "./media/images/a4c-tapse-mmode-img.webp",
  "./media/images/a4c-tdi-ee27-img.webp",
  "./media/images/a4c-tr-cw-415-img.webp",
  "./media/images/a4c-tr-cw-pasp-img.webp",
  "./media/images/a5c-as-cw-severe-img.webp",
  "./media/images/a5c-lvotd-img.webp",
  "./media/images/a5c-prosthetic-av-thrombus-cw-img.webp",
  "./media/images/a5c-sam-dagger-cw-img.webp",
  "./media/images/a5c-vti-img.webp",
  "./media/images/a5c-vti-panel-img.webp",
  "./media/images/aaa-axial-measure-img.webp",
  "./media/images/aaa-dissection-color-img.webp",
  "./media/images/aaa-dissection-flap-img.webp",
  "./media/images/aaa-mural-thrombus-img.webp",
  "./media/images/aaa-normal-img.webp",
  "./media/images/aaa-sagittal-measure-img.webp",
  "./media/images/airway-ett-confirm-img.webp",
  "./media/images/airway-larynx-vocal-img.webp",
  "./media/images/airway-thyroid-nodule-img.webp",
  "./media/images/airway-trachea-normal-img.webp",
  "./media/images/airway-vocal-cords-labeled-img.webp",
  "./media/images/appendix-appendicolith-img.webp",
  "./media/images/appendix-layered-wall-img.webp",
  "./media/images/appendix-phlegmon-img.webp",
  "./media/images/appendix-target-12mm-img.webp",
  "./media/images/ascites-cirrhosis-labeled-img.webp",
  "./media/images/ascites-floating-bowel-img.webp",
  "./media/images/ascites-iea-pseudoaneurysm-color-img.webp",
  "./media/images/ascites-iea-to-and-fro-pw-img.webp",
  "./media/images/ascites-macronodular-liver-img.webp",
  "./media/images/bladder-3d-measure-img.webp",
  "./media/images/bladder-3d-measure2-img.webp",
  "./media/images/bladder-foley-img.webp",
  "./media/images/bladder-misplaced-img.webp",
  "./media/images/bowel-intussusception-long-img.webp",
  "./media/images/bowel-intussusception-target-img.webp",
  "./media/images/bowel-pneumatosis-edema-img.webp",
  "./media/images/bowel-pneumoperitoneum-stripe-img.webp",
  "./media/images/bowel-sbo-dilated-compare-img.webp",
  "./media/images/cardiac-probe-echo-photo.webp",
  "./media/images/cbd-color-vs-ha-img.webp",
  "./media/images/cbd-distal-stone-dilated-img.webp",
  "./media/images/cbd-filling-defect-color-img.webp",
  "./media/images/cbd-hilum-chd-color-img.webp",
  "./media/images/cbd-normal-color-img.webp",
  "./media/images/cbd-severe-dilated-ampulla-img.webp",
  "./media/images/cbd-stone-arrow-color-img.webp",
  "./media/images/dia-dtf-measure-img.webp",
  "./media/images/dia-weaning-mmode-img.webp",
  "./media/images/diaphragm-pleura-img.webp",
  "./media/images/dvt-cfv-doppler-img.webp",
  "./media/images/dvt-cfv-nocomp-img.webp",
  "./media/images/dvt-groin-dual-comp-img.webp",
  "./media/images/dvt-icu-screen-img.webp",
  "./media/images/dvt-pop-baker-cyst-img.webp",
  "./media/images/dvt-pop-clot-img.webp",
  "./media/images/dvt-pop-thrombus-color-img.webp",
  "./media/images/dvt-sfj-labeled-img.webp",
  "./media/images/fem-color-long-short-img.webp",
  "./media/images/femoral-anatomy-img.webp",
  "./media/images/femoral-pitfall-img.webp",
  "./media/images/femoral-pseudoaneurysm-color-img.webp",
  "./media/images/gastric-full-uotw-img.webp",
  "./media/images/gastric-gi-ultrasound-img.webp",
  "./media/images/gastric-starry-fluid-img.webp",
  "./media/images/gb-cbd-dilated-color-img.webp",
  "./media/images/gb-chole-img.webp",
  "./media/images/gb-emphysematous-gas-img.webp",
  "./media/images/gb-impacted-stone-img.webp",
  "./media/images/gb-normal-cbd-img.webp",
  "./media/images/gb-perforated-empyema-img.webp",
  "./media/images/gb-perifluid-img.webp",
  "./media/images/gb-sludge-stones-img.webp",
  "./media/images/hv-reversal-img.webp",
  "./media/images/ijv-anatomy2-img.webp",
  "./media/images/ijv-normal-img.webp",
  "./media/images/ijv-thrombus-img.webp",
  "./media/images/ivc-dilated-tr-img.webp",
  "./media/images/ivc-measure-img.webp",
  "./media/images/ivc-mmode-plethora-img.webp",
  "./media/images/ivc-thrombus-ra-img.webp",
  "./media/images/ivc-vexus-g3-218mm-img.webp",
  "./media/images/kidney-acute-pyelo-img.webp",
  "./media/images/kidney-hydro-doppler-img.webp",
  "./media/images/kidney-hydro-grade3-severe-img.webp",
  "./media/images/kidney-hydro-img.webp",
  "./media/images/kidney-normal-img.webp",
  "./media/images/kidney-perf-grade1-power-img.webp",
  "./media/images/kidney-perf-grade3-color-pw-img.webp",
  "./media/images/kidney-renal-artery-thrombosis-img.webp",
  "./media/images/kidney-rri-duplex-img.webp",
  "./media/images/kidney-rri-img.webp",
  "./media/images/kidney-twinkling-color-img.webp",
  "./media/images/kidney-twinkling2-img.webp",
  "./media/images/kidney-vexus-irv-diastolic-img.webp",
  "./media/images/liver-abscess-gas-img.webp",
  "./media/images/liver-abscess-seg6-img.webp",
  "./media/images/liver-cirrhosis-nodular-4panel-img.webp",
  "./media/images/liver-color-gain-flash-artifact-img.webp",
  "./media/images/liver-focal-mass-hcc-img.webp",
  "./media/images/liver-left-lobe-nodular-surface-img.webp",
  "./media/images/liver-portal-htn-vascularity-img.webp",
  "./media/images/liver-portal-vein-thrombosis-color-img.webp",
  "./media/images/liver-push-nodular-ascites-img.webp",
  "./media/images/liver-vexus-hv-sreversal-img.webp",
  "./media/images/liver-vexus-pv-pulsatile-img.webp",
  "./media/images/lung-aline-img.webp",
  "./media/images/lung-ant-bline-vs-rib-reverb-img.webp",
  "./media/images/lung-ant-lungpoint-classic-img.webp",
  "./media/images/lung-ant-normal-anatomy-shadow-img.webp",
  "./media/images/lung-ant-physics-reverb-img.webp",
  "./media/images/lung-barcode-mmode-img.webp",
  "./media/images/lung-bat-img.webp",
  "./media/images/lung-lus12-ards-subpleural-img.webp",
  "./media/images/lung-mmode-ptx-img.webp",
  "./media/images/lung-pe-subpleural-small-img.webp",
  "./media/images/lung-pe-wedge-infarct-img.webp",
  "./media/images/lung-plaps-dynamic-air-bronchogram-img.webp",
  "./media/images/lung-plaps-quad-sinusoid-img.webp",
  "./media/images/lung-plaps-shred-tissue-img.webp",
  "./media/images/lung-point-ptx-img.webp",
  "./media/images/lung-point-ptx2-img.webp",
  "./media/images/luq-free-fluid-img.webp",
  "./media/images/luq-spleen-img.webp",
  "./media/images/luq-spleen2-img.webp",
  "./media/images/lus-blines-img.webp",
  "./media/images/lus-zones-img.webp",
  "./media/images/morison-fluid-img.webp",
  "./media/images/morison-normal-img.webp",
  "./media/images/muscle-rf-csa-4panel-img.webp",
  "./media/images/muscle-rf-csa-sft-qmt-img.webp",
  "./media/images/muscle-rf-probe-quad-img.webp",
  "./media/images/onsd-icp-high-img.webp",
  "./media/images/onsd-measure-img.webp",
  "./media/images/onsd-ocular-3panel-img.webp",
  "./media/images/onsd-papilledema-caliper-img.webp",
  "./media/images/onsd-realtime-icu-img.webp",
  "./media/images/pancreas-necrosis-img.webp",
  "./media/images/piv-basilic-brachial-img.webp",
  "./media/images/piv-vein-ultrasound-img.webp",
  "./media/images/plaps-effusion-hd-img.webp",
  "./media/images/plaps-empyema-septated-img.webp",
  "./media/images/plaps-hemothorax-hematocrit-img.webp",
  "./media/images/plaps-hemothorax-uotw-img.webp",
  "./media/images/plaps-quad-img.webp",
  "./media/images/plaps-seashore-img.webp",
  "./media/images/plaps-shred-sign-img.webp",
  "./media/images/plax-ash-caliper-img.webp",
  "./media/images/plax-av-endocarditis-img.webp",
  "./media/images/plax-dcm-epss-mmode-img.webp",
  "./media/images/plax-mmode-normal-img.webp",
  "./media/images/plax-mr-cw-img.webp",
  "./media/images/plax-mv-endocarditis-img.webp",
  "./media/images/plax-normal-img.webp",
  "./media/images/plax-sinus-dissection-img.webp",
  "./media/images/psax-av-mercedes-img.webp",
  "./media/images/psax-ms-mva-19-img.webp",
  "./media/images/psax-normal-img.webp",
  "./media/images/psax-rvot-pat-6060-pw-img.webp",
  "./media/images/psax-severe-ms-mva-095-img.webp",
  "./media/images/psax-tv-endocarditis-img.webp",
  "./media/images/pv-cirrhosis-doppler-img.webp",
  "./media/images/pv-vexus-pulsatile-img.webp",
  "./media/images/radial-depth-img.webp",
  "./media/images/radial-diam-img.webp",
  "./media/images/radial-dntp-img.webp",
  "./media/images/ruq-mirror-image-artifact-img.webp",
  "./media/images/soft-abscess-color-rim-img.webp",
  "./media/images/soft-cellulitis-abscess-joint-img.webp",
  "./media/images/soft-joint-synovitis-effusion-img.webp",
  "./media/images/soft-knee-effusion-img.webp",
  "./media/images/soft-muscle-hematoma-img.webp",
  "./media/images/soft-necrotizing-fasciitis-gas-img.webp",
  "./media/images/soft-pyomyositis-4panel-img.webp",
  "./media/images/soft-septated-hematoma-img.webp",
  "./media/images/spine-epidural-landmark-img.webp",
  "./media/images/spine-lumbar-epidural-realtime-img.webp",
  "./media/images/spine-lumbar-sawtooth-panoramic-img.webp",
  "./media/images/spine-sagittal-layers-img.webp",
  "./media/images/spleen-rupture-hematoma-color-img.webp",
  "./media/images/ssn-desc-aorta-dissection-img.webp",
  "./media/images/ssn-mmode-reverb-pitfall-img.webp",
  "./media/images/subclavian-dvt-img.webp",
  "./media/images/subclavian-guidewire-img.webp",
  "./media/images/subclavian-inplane-img.webp",
  "./media/images/tcd-arrest-3stage-compare-img.webp",
  "./media/images/tcd-brain-death-reversed-img.webp",
  "./media/images/tcd-brain-death-spikes-img.webp",
  "./media/images/tcd-coma-to-arrest-series-img.webp",
  "./media/images/tcd-icp-spike-onsd-img.webp",
  "./media/images/tcd-mca-waveform-ecmo-img.webp",
  "./media/images/tcd-midline-shift-bmode-img.webp",
  "./media/images/tcd-sah-vasospasm-mca-img.webp",
  "./media/images/vasc-arterial-3to1-pw-img.webp",
  "./media/images/vasc-arterial-aliasing-pw-img.webp",
  "./media/images/vasc-arterial-thrombosis-cutoff-img.webp",
  "./media/images/vasc-carotid-tp-comp-img.webp",
  "./media/images/vasc-femoral-flap-doppler-img.webp",
  "./media/images/vasc-radial-occlusion-img.webp",
  "./media/images/vasc-radial-thromb-pw-img.webp",
  "./media/images/vasc-subclav-occl-annot-img.webp",
  "./media/images/vasc-subclav-picc-long-img.webp",
  "./media/images/vexus-practical-1-img.webp",
  "./media/images/vexus-practical-2-img.webp",
  "./media/images/vexus-practical-3-img.webp",
  "./media/images/vexus-pv-0vs2-pw-img.webp",
  "./media/images/vexus-tri-img.webp",
  "./media/posters/a2c-apical-aneurysm-clip.webp",
  "./media/posters/a2c-dcm-clip.webp",
  "./media/posters/a2c-inferior-aneurysm-clip.webp",
  "./media/posters/a2c-lv-sec-smoke-clip.webp",
  "./media/posters/a2c-normal-clip.webp",
  "./media/posters/a3c-ar-color-clip.webp",
  "./media/posters/a3c-dcm-clip.webp",
  "./media/posters/a3c-endocarditis-clip.webp",
  "./media/posters/a3c-hocm-sam-clip.webp",
  "./media/posters/a4c-apical-hcm-clip.webp",
  "./media/posters/a4c-apical-hcm-color-clip.webp",
  "./media/posters/a4c-apical-hcm-spade-clip.webp",
  "./media/posters/a4c-apical-thrombus-clip.webp",
  "./media/posters/a4c-constrictive-peri-clip.webp",
  "./media/posters/a4c-contrast-r2l-shunt-clip.webp",
  "./media/posters/a4c-la-myxoma-clip.webp",
  "./media/posters/a4c-lv-sec-smoke-clip.webp",
  "./media/posters/a4c-mr-color-clip.webp",
  "./media/posters/a4c-normal-clip.webp",
  "./media/posters/a4c-pap-rupture-mr-clip.webp",
  "./media/posters/a4c-pe-uotw-clip.webp",
  "./media/posters/a4c-pfo-bubble-clip.webp",
  "./media/posters/a4c-restrictive-clip.webp",
  "./media/posters/a4c-rvstrain-clip.webp",
  "./media/posters/a4c-severe-hcm-clip.webp",
  "./media/posters/a4c-takotsubo-clip.webp",
  "./media/posters/a4c-takotsubo-recovery-clip.webp",
  "./media/posters/a4c-tr-color-clip.webp",
  "./media/posters/a4c-tv-stenosis-pacer-clip.webp",
  "./media/posters/a5c-ar-color-clip.webp",
  "./media/posters/a5c-severe-as-ar-clip.webp",
  "./media/posters/aaa-dissection-color-clip.webp",
  "./media/posters/aaa-dissection-flap-clip.webp",
  "./media/posters/bladder-jet-clip.webp",
  "./media/posters/bladder-trauma-clip.webp",
  "./media/posters/diaphragm-uotw-clip.webp",
  "./media/posters/dvt-pop-valve-clip.webp",
  "./media/posters/gastric-full-uotw-clip.webp",
  "./media/posters/gb-normal-clip.webp",
  "./media/posters/ivc-constrictive-dilated-clip.webp",
  "./media/posters/ivc-myocarditis-plethora-clip.webp",
  "./media/posters/ivc-normal-clip.webp",
  "./media/posters/ivc-plethoric-clip.webp",
  "./media/posters/kidney-scan-clip.webp",
  "./media/posters/lung-myocarditis-blines-clip.webp",
  "./media/posters/lung-plaps-fibrin-clip.webp",
  "./media/posters/lung-plaps-pneumo-ab-clip.webp",
  "./media/posters/lung-pleural-clip.webp",
  "./media/posters/lung-ptx-uotw-clip.webp",
  "./media/posters/lus-scan-clip.webp",
  "./media/posters/morison-trauma-clip.webp",
  "./media/posters/plaps-consol-clip.webp",
  "./media/posters/plax-ar-color-clip.webp",
  "./media/posters/plax-as-ar-color-clip.webp",
  "./media/posters/plax-dissection-clip.webp",
  "./media/posters/plax-effusion-clip.webp",
  "./media/posters/plax-endocarditis-clip.webp",
  "./media/posters/plax-flail-mr-color-clip.webp",
  "./media/posters/plax-flail-mv-clip.webp",
  "./media/posters/plax-hcm-diastolic-clip.webp",
  "./media/posters/plax-mech-mv-clip.webp",
  "./media/posters/plax-ms-hockey-clip.webp",
  "./media/posters/plax-myocarditis-uotw7-clip.webp",
  "./media/posters/plax-normal-clip.webp",
  "./media/posters/plax-pleuroperi-clip.webp",
  "./media/posters/plax-pvl-aortic-color-clip.webp",
  "./media/posters/plax-pvl-mitral-color-clip.webp",
  "./media/posters/plax-restrictive-clip.webp",
  "./media/posters/plax-severe-as-clip.webp",
  "./media/posters/psax-apex-normal-clip.webp",
  "./media/posters/psax-ar-color-clip.webp",
  "./media/posters/psax-as-severe-clip.webp",
  "./media/posters/psax-av-veg-clip.webp",
  "./media/posters/psax-bav-2d-clip.webp",
  "./media/posters/psax-dsign-clip.webp",
  "./media/posters/psax-effusion-clip.webp",
  "./media/posters/psax-mi-vsr-2d-clip.webp",
  "./media/posters/psax-mi-vsr-color-clip.webp",
  "./media/posters/psax-normal-clip.webp",
  "./media/posters/psax-pap-real-clip.webp",
  "./media/posters/psax-pap-rupture-clip.webp",
  "./media/posters/psax-restrictive-clip.webp",
  "./media/posters/psax-tr-color-clip.webp",
  "./media/posters/sc4c-asd-type2-clip.webp",
  "./media/posters/sc4c-cardiac-arrest-cpr-clip.webp",
  "./media/posters/sc4c-collapse-clip.webp",
  "./media/posters/sc4c-mi-vsr-clip.webp",
  "./media/posters/sc4c-normal-clip.webp",
  "./media/posters/sc4c-ra-myxoma-clip.webp",
  "./media/posters/sc4c-tamponade-clip.webp",
  "./media/posters/sc4c-tamponade-echo-clip.webp",
  "./media/posters/sc4c-tr-color-clip.webp",
  "./media/posters/soft-rectus-hematoma-clip.webp",
  "./media/posters/ssn-arch-color-clip.webp",
  "./media/posters/ssn-arch-normal-clip.webp",
  "./media/posters/ssn-dissection-flap-clip.webp",
  "./media/posters/ssn-typea-dissection-clip.webp",
  "./media/posters/vexus-hv-reversal-clip.webp"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/** 为离线缓存中的 MP4 视频构造精准的 206 Partial Content 响应，保障 Safari / Chrome 无网流畅播放 */
async function buildRangeResponse(cachedResponse, rangeHeader) {
  const buf = await cachedResponse.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  if (!match) return new Response(buf, { status: 200, headers: cachedResponse.headers });

  const start = match[1] ? parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': 'bytes */' + total },
    });
  }
  const sliced = buf.slice(start, end + 1);
  const headers = new Headers(cachedResponse.headers);
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + total);
  headers.set('Content-Length', String(sliced.byteLength));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：联网优先拉取最新版，3.2 秒超时熔断秒切本地离线壳
  if (request.mode === 'navigate') {
    event.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const fallbackToCache = () => {
          caches
            .match('./index.html')
            .then((cached) => cached || caches.match('./'))
            .then((res) => {
              if (!settled && res) {
                settled = true;
                resolve(res);
              }
            });
        };
        const timer = setTimeout(fallbackToCache, 3200);
        fetch(request)
          .then((response) => {
            clearTimeout(timer);
            if (response && response.ok) {
              const copy1 = response.clone();
              const copy2 = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put('./index.html', copy1);
                cache.put('./', copy2);
              });
              if (!settled) {
                settled = true;
                resolve(response);
              }
            } else {
              fallbackToCache();
            }
          })
          .catch(() => {
            clearTimeout(timer);
            fallbackToCache();
          });
      })
    );
    return;
  }

  // 视频 Range 请求特殊处理：优先命中整包缓存返回 206 切片，未缓存则直连网络并顺带整包写入缓存
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cleanReq = new Request(url.href, { method: 'GET' });
        const cached = await cache.match(cleanReq);
        if (cached) {
          return buildRangeResponse(cached, rangeHeader);
        }
        try {
          const netRes = await fetch(request);
          // 顺手后台拉一份完整视频落盘供下次离线秒开
          fetch(cleanReq)
            .then((fullRes) => {
              if (fullRes && fullRes.status === 200) {
                cache.put(cleanReq, fullRes.clone()).catch(() => {});
              }
            })
            .catch(() => {});
          return netRes;
        } catch {
          return new Response('', { status: 503, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 其他静态资源（JS/CSS/图谱/图标）：Cache-First + 网络回填
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});

async function broadcastToClients(payload) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage(payload);
  }
}

async function getMediaCacheStats() {
  const cache = await caches.open(CACHE_NAME);
  let cachedCount = 0;
  for (const rel of FULL_MEDIA_URLS) {
    const abs = new URL(rel, self.registration.scope).href;
    const hit = await cache.match(abs);
    if (hit) cachedCount++;
  }
  return { cachedCount, totalCount: FULL_MEDIA_URLS.length };
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'GET_CACHE_STATUS') {
    event.waitUntil(
      getMediaCacheStats().then((stats) => {
        broadcastToClients({ type: 'CACHE_STATUS', ...stats });
      })
    );
  }
  if (data.type === 'CACHE_ALL_MEDIA') {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        let done = 0;
        const total = FULL_MEDIA_URLS.length;
        const batchSize = 6;
        for (let i = 0; i < total; i += batchSize) {
          const batch = FULL_MEDIA_URLS.slice(i, i + batchSize);
          await Promise.all(
            batch.map(async (rel) => {
              const abs = new URL(rel, self.registration.scope).href;
              const exists = await cache.match(abs);
              if (!exists) {
                try {
                  const res = await fetch(abs);
                  if (res && res.status === 200) {
                    await cache.put(abs, res);
                  }
                } catch {
                  // 单文件偶发断网忽略
                }
              }
              done++;
            })
          );
          await broadcastToClients({ type: 'CACHE_PROGRESS', cachedCount: done, totalCount: total });
        }
        const finalStats = await getMediaCacheStats();
        await broadcastToClients({ type: 'CACHE_DONE', ...finalStats });
      })()
    );
  }
});
