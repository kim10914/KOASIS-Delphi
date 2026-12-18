// 설치 가능 조건 충족용 최소 서비스 워커. 오프라인 캐시는 두지 않는다.
// Chrome 블로그(developer.chrome.com/blog/update-install-criteria)에 따르면 메뉴의 "앱 설치"만
// 108(모바일)/112(데스크톱)부터 핸들러 없이 가능하고, 설치 프롬프트 표시 판단은 fetch 핸들러를 계속 본다.
// 이 서술은 해당 글 기준이며 실기기 확인이 필요하다.
// 그래서 페이지 이동(navigate) 요청만 네트워크로 그대로 통과시킨다.
// Supabase 등 그 밖의 요청은 respondWith 를 호출하지 않아 브라우저 기본 처리를 그대로 탄다.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request));
  }
});
