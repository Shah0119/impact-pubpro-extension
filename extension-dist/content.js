var constants = {
  APP_WIDTH: 420,
  APP_TOP_OFFSET: 15,
  APPID: "#impactapp",
  MAX_HEIGHT: 3e3,
  MIN_HEIGHT: 50,
  MAX_WIDTH: 1024,
  MIN_WIDTH: 300,
  LEADING_ZEROS: 5,
  TARGET_ORIGIN: `chrome-extension://${chrome.runtime.id}`
};
let APP_WIDTH = constants.APP_WIDTH;
let APP_TOP_OFFSET = constants.APP_TOP_OFFSET;
let APPID = constants.APPID;
let MAX_HEIGHT = constants.MAX_HEIGHT;
let MIN_HEIGHT = constants.MIN_HEIGHT;
let MAX_WIDTH = constants.MAX_WIDTH;
let MIN_WIDTH = constants.MIN_WIDTH;
let LEADING_ZEROS = constants.LEADING_ZEROS;
let TARGET_ORIGIN = constants.TARGET_ORIGIN;
function handleError(event) {
  var _a, _b;
  const errorDetails = {
    message: ((_a = event == null ? void 0 : event.error) == null ? void 0 : _a.message) || "No error message",
    stack: (_b = event == null ? void 0 : event.error) == null ? void 0 : _b.stack,
    class_name: "cs"
  };
  try {
    chrome.runtime.sendMessage({
      action: `${chrome.runtime.id}-logErrorToServer`,
      address: "background",
      error: JSON.stringify(errorDetails)
    });
  } catch (e) {
    console.error("Failed to send error to background script:", e);
    console.error("Original error:", errorDetails);
  }
}
function setupErrorHandling() {
  window.addEventListener("error", handleError);
}
function delay(delayInms) {
  return new Promise((resolve) => setTimeout(resolve, delayInms));
}
function toDataURL(url, callback) {
  var xhr = new XMLHttpRequest();
  xhr.onload = function() {
    var reader = new FileReader();
    reader.onloadend = function() {
      callback(reader.result);
    };
    reader.readAsDataURL(xhr.response);
  };
  xhr.open("GET", url);
  xhr.responseType = "blob";
  xhr.send();
}
let last_feed_element_selected = null;
function runPageActions(actions) {
  for (let i = 0; i < actions.length; i++) {
    if (actions[i] !== void 0) {
      if (actions[i]["click"] !== void 0) {
        let e = document.querySelector(actions[i]["click"]);
        if (e != void 0 && e != null) {
          e.click();
        }
      }
    }
  }
}
function getPageElement(request, parent = document) {
  try {
    const result = parent.querySelector(request.selector);
    if (!result) {
      return "";
    }
    [...result.querySelectorAll('div[id^="trxppp"]')].map(
      (e) => e.remove()
    );
    let response;
    let element = result;
    if (request.fnName && request.fnParameter && typeof result[request.fnName] === "function") {
      element = result[request.fnName](request.fnParameter);
    }
    if (request.attrbt === "innerHTML") {
      response = element.innerHTML;
    } else if (request.attrbt === "src") {
      response = element.getAttribute("src");
    } else if (request.attrbt === "data-src") {
      response = element.getAttribute("data-src");
    } else if (request.attrbt === "innerText") {
      response = element.innerText;
    } else if (request.attrbt === "data-lazy-src") {
      response = element.dataset.lazySrc;
    } else if (request.attrbt === "content") {
      response = element.getAttribute("content");
    } else if (request.attrbt === "href") {
      response = element.getAttribute("href");
    } else if (request.attrbt === "lastChild") {
      response = element.lastChild.data;
    } else {
      if (element.hasAttribute(request.attrbt)) {
        response = element.getAttribute(request.attrbt);
      } else {
        response = "";
      }
    }
    return response;
  } catch (e) {
    console.log(e);
    return "";
  }
}
async function getMultiplePageElement(request, parent = document) {
  if (request.pre_actions !== void 0) {
    runPageActions(request.pre_actions);
    await delay(3e3);
  }
  var elements = parent.querySelectorAll(request.selector);
  if (request.post_actions !== void 0) {
    runPageActions(request.post_actions);
  }
  if (typeof elements !== "undefined" && elements) {
    var content = [];
    var anchor_tags_hrefs = [];
    var cleanup_queries = [];
    if (typeof request.content_cleanup !== "undefined" && request.content_cleanup) {
      cleanup_queries = request.content_cleanup.split("\n");
    }
    elements.forEach(
      (element2) => [...element2.querySelectorAll('div[id^="trxppp"]')].map(
        (e) => e.remove()
      )
    );
    var tmp_cleanup_items = void 0;
    let element = false;
    var content_data = {};
    for (var j = 0; j < elements.length; j++) {
      element = elements[j].cloneNode(true);
      if (cleanup_queries.length > 0) {
        for (var k = 0; k < cleanup_queries.length; k++) {
          try {
            if (cleanup_queries[k] !== void 0 && cleanup_queries[k] !== "") {
              tmp_cleanup_items = element.querySelectorAll(
                cleanup_queries[k]
              );
              if (tmp_cleanup_items.length > 0) {
                for (var l = 0; l < tmp_cleanup_items.length; l++) {
                  tmp_cleanup_items[l].parentNode.removeChild(
                    tmp_cleanup_items[l]
                  );
                }
              }
            }
          } catch (e) {
            console.log(e);
          }
        }
      }
      var anchor_tags = element.getElementsByTagName("a");
      if (typeof anchor_tags !== "undefined" && anchor_tags) {
        for (var x in anchor_tags) {
          if (typeof anchor_tags[x].href !== "undefined" && anchor_tags[x].href) {
            anchor_tags_hrefs.push(anchor_tags[x].href);
          }
        }
      }
      if (request.attrbt == "innerHTML" && typeof element.innerHTML !== "undefined" && element.innerHTML !== "undefined" && element.innerHTML) {
        content.push(element.innerHTML);
      } else if (request.attrbt == "src" && typeof element.src !== "undefined" && element.src !== "undefined" && element.src) {
        content.push(element.src);
      } else if (request.attrbt == "href" && typeof element.href !== "undefined" && element.href !== "undefined" && element.href) {
        content.push(element.href);
      }
    }
    if (typeof content !== "undefined" && content) {
      content_data["content"] = content;
    }
    if (typeof anchor_tags_hrefs !== "undefined" && anchor_tags_hrefs.length > 0) {
      content_data["anchor_tags_hrefs"] = anchor_tags_hrefs;
    }
    return content_data;
  }
  return content_data;
}
function checkScrollEnded() {
  clearTimeout(window.trxv4.isScrolling);
  window.trxv4.isScrolling = setTimeout(async () => {
    await checkFeedMainPost(window.trxv4.scrollRequest);
  }, 150);
}
function startListingToScrollStop(request) {
  window.trxv4.scrollRequest = request;
  window.trxv4.scrollTimer = null;
  last_feed_element_selected = null;
  window.addEventListener("scroll", checkScrollEnded, false);
}
async function checkFeedMainPost(request) {
  if (!request) {
    return;
  }
  var x = window.innerWidth / 2;
  var y = window.innerHeight / 2;
  let e = document.elementFromPoint(x, y);
  if (!e) return;
  var parent = e.parentElement.closest(request.parent);
  if (last_feed_element_selected !== null && last_feed_element_selected === parent) {
    return;
  }
  last_feed_element_selected = parent;
  if (!parent) return;
  if (request.items !== void 0) {
    let keys = Object.keys(request.items);
    let params = {
      tabid: request.tabid,
      social_domain: request.domain
    };
    if (keys.length > 0) {
      for (let i = 0; i < keys.length; i++) {
        if (request.items[keys[i]].is_single === "1") {
          params[keys[i]] = getPageElement(request.items[keys[i]], parent);
          if (request.items[keys[i]].cleanr !== void 0 && typeof params[keys[i]] === "string") {
            let r = new RegExp(request.items[keys[i]].cleanr);
            params[keys[i]] = params[keys[i]].replace(r, "");
          }
          if (keys[i] == "creator_logo" && params[keys[i]] !== void 0 && params[keys[i]] !== "" && typeof params[keys[i]] === "string") {
            toDataURL(params[keys[i]], function(re) {
              chrome.runtime.sendMessage({
                runid: chrome.runtime.id,
                address: "ui",
                action: "update_scarpe_data",
                params: {
                  "creator_logo": re,
                  tabid: request.tabid
                }
              });
            });
          }
        } else {
          params[keys[i]] = await getMultiplePageElement(request.items[keys[i]], parent);
        }
      }
    }
    if (params !== void 0) {
      chrome.runtime.sendMessage({
        runid: chrome.runtime.id,
        address: "ui",
        action: "new_scarpe_data",
        params
      });
    }
  }
}
var domChangeCallback = function(mutationsList, isNotification) {
  let isSrcEmpty = false;
  for (var mutation of mutationsList) {
    if (mutation.type == "attributes") {
      if (mutation.attributeName === "src" && mutation.target.id === APPID.replace("#", "")) {
        const val = mutation.target.getAttribute && mutation.target.getAttribute("src");
        if (!mutation.target.hasAttribute("src") || val === "" || val === null || val === "about:blank") {
          isSrcEmpty = true;
        }
      }
    }
  }
  if (isSrcEmpty && !isNotification) {
    setTimeout(function() {
      openExtensionInPopup();
    }, 50);
  }
};
var openExtensionInPopup = function() {
  var src = chrome.runtime.getURL("index.html");
  let url = (
    // for local 'http://localhost:3000/';
    src + "?url=" + encodeURIComponent(window.location.href) + "&runid=" + window.trxv4.runid + "&tabid=" + window.trxv4.tabid
  );
  let uu = window.document.getElementById("impactapp");
  if (window.trxv4.trx_iframe.src === null || window.trxv4.trx_iframe.src === "" || uu === null) {
    if (uu !== null) {
      try {
        document.body.removeChild(window.trxv4.trx_node);
      } catch (e) {
        console.log(e);
      }
    }
    chrome.runtime.sendMessage(
      {
        action: `${chrome.runtime.id}-open-popup-win`,
        address: "background",
        data: {
          url,
          type: "popup",
          height: 850,
          width: 450,
          focused: true
        }
      }
    );
  }
};
var getFrameOrBuildWithWrapper = function(style, isNotification) {
  window.trxv4.trx_iframe = document.querySelector(APPID);
  if (window.trxv4.trx_iframe) {
    window.trxv4.trx_iframe.parentNode.removeChild(window.trxv4.trx_iframe);
    window.trxv4.trx_iframe = null;
    window.trxv4.trx_node.parentNode.removeChild(window.trxv4.trx_node);
    window.trxv4.trx_outer_iframe_styles.parentNode.removeChild(window.trxv4.trx_outer_iframe_styles);
  }
  if (window.trxv4.trx_iframe === null) {
    window.trxv4.trx_node = document.createElement("div");
    window.trxv4.trx_node.id = "trx_node";
    window.trxv4.trx_node.style = "height:100%;width:100%;";
    window.trxv4.trx_iframe = document.createElement("iframe");
    window.trxv4.trx_iframe.id = APPID.replace("#", "");
    window.trxv4.trx_iframe.style = "height:100%;width:100%;border:none";
    window.trxv4.trx_iframe.allow = "clipboard-write *";
    window.trxv4.trx_outer_iframe_styles = document.createElement("style");
    window.trxv4.trx_outer_iframe_styles.innerText = "iframe" + APPID + " {display: block !important;}";
    document.head.appendChild(window.trxv4.trx_outer_iframe_styles);
    var observer = new MutationObserver((e) => {
      setTimeout(() => domChangeCallback(e, isNotification), 50);
    });
    var observerConfig = { attributes: true, attributeFilter: ["src"] };
    observer.observe(window.trxv4.trx_iframe, observerConfig);
    window.trxv4.trx_node.append(window.trxv4.trx_iframe);
    var nodeObserver = new MutationObserver(function(mutations) {
      for (const m of mutations) {
        if (m.type === "childList" && window.trxv4 && window.trxv4.trx_node) {
          const current = window.trxv4.trx_node.querySelector("iframe");
          if (!current && !isNotification) {
            console.log("iframe removed from trx_node. opening popup");
            setTimeout(function() {
              document.body.removeChild(window.trxv4.trx_node);
              openExtensionInPopup();
            }, 50);
            nodeObserver.disconnect();
          }
        }
      }
    });
    nodeObserver.observe(window.trxv4.trx_node, { childList: true });
    document.body.appendChild(window.trxv4.trx_node);
  }
  window.trxv4.trx_node.setAttribute("style", style);
  return window.trxv4.trx_iframe;
};
async function closeExtensionIfOpen() {
  if (window.trxv4.trx_node !== void 0) {
    try {
      chrome.runtime.sendMessage({
        action: `${chrome.runtime.id}-trackEvent`,
        address: "background",
        payload: {
          eventName: "close_extension",
          eventParams: {},
          url: window.location.href,
          userAgent: navigator.userAgent,
          title: document.title
        }
      });
    } catch (e) {
      console.log("tracking from content script failed:", e);
    }
    document.body.removeChild(window.trxv4.trx_node);
    window.trxv4.trx_iframe = null;
    window.trxv4.trx_node = void 0;
  }
}
let LAST_RUNAPP_ID = null;
function runNotification(request) {
  let style = "position: fixed;";
  style += `width: 1px;height:1px;display:inline-grid;top: 12px;right: 8px;`;
  style += "z-index: 9000000;overflow-y: hidden;border-radius: 8px;box-shadow: rgba(0, 0, 0, 0.5) 0px 10px 16px;font-size: 16px;background: white;";
  window.trxv4.trx_iframe = document.querySelector(APPID);
  if (window.trxv4.trx_iframe) {
    return;
  }
  window.trxv4.trx_iframe = getFrameOrBuildWithWrapper(style, true);
  const channel = new MessageChannel();
  window.trxv4.iframePort = channel.port1;
  let src = chrome.runtime.getURL("index.html");
  window.trxv4.trx_iframe.onload = () => {
    try {
      window.trxv4.trx_iframe.contentWindow.postMessage("init-port", TARGET_ORIGIN, [channel.port2]);
    } catch (e) {
      console.error("failed to send channel port to iframe.", e);
    }
  };
  window.trxv4.trx_iframe.src = src + "?url=" + encodeURIComponent(window.location.href) + "&runid=" + window.trxv4.runid + "&tabid=" + window.trxv4.tabid + "&view=" + request.view;
  window.trxv4.trx_iframe.frameBorder = 0;
}
function runApp(request) {
  if (request.id === LAST_RUNAPP_ID)
    return;
  LAST_RUNAPP_ID = request.id;
  window.trxv4.trx_iframe = document.querySelector(APPID);
  if (window.trxv4.trx_iframe) {
    const iframeSrc = window.trxv4.trx_iframe.src;
    let isNotificationView = false;
    try {
      const url = new URL(iframeSrc);
      const viewParam = url.searchParams.get("view");
      isNotificationView = viewParam === "affiliation-notification" || viewParam === "advertiser-notification";
    } catch (error) {
      console.error("something went wrong:", error);
    }
    removeApp();
    if (!isNotificationView) return;
  }
  let maxHeight = (window.innerHeight - APP_TOP_OFFSET) * 0.98;
  let style = `position: fixed;transition: height 0.3s ease-out; max-height: ${maxHeight}px !important;`;
  if (request.hidden === true) {
    style += "width: 1px;height: 1px;top: 0px;right: 0px;";
  } else {
    style += `width: ${APP_WIDTH}px;height: ${maxHeight};top: ${APP_TOP_OFFSET}px;right: 7px;`;
  }
  style += "z-index: 9000000;overflow-y: hidden;display:inline-grid; border-radius: 8px;box-shadow: 0px 5px 25px 0px rgba(29, 28, 29, 0.5);font-size: 16px;background: white;";
  window.trxv4.trx_iframe = getFrameOrBuildWithWrapper(style);
  const channel = new MessageChannel();
  window.trxv4.iframePort = channel.port1;
  let src = chrome.runtime.getURL("index.html");
  window.trxv4.trx_iframe.onload = function() {
    try {
      window.trxv4.trx_iframe.contentWindow.postMessage("init-port", TARGET_ORIGIN, [channel.port2]);
    } catch (e) {
      console.error("failed to send channel port to iframe.", e);
    }
    var handleWindowChange = function(e) {
      if (!window.trxv4.trx_iframe || !window.trxv4.trx_iframe["contentWindow"]) return;
      window.trxv4.trx_iframe["contentWindow"].postMessage(
        {
          action: "parent_window_" + e.type,
          params: { type: e.type }
        },
        "*"
      );
    };
    window.removeEventListener("focus", handleWindowChange);
    window.addEventListener("focus", handleWindowChange);
    window.removeEventListener("blur", handleWindowChange);
    window.addEventListener("blur", handleWindowChange);
    window.removeEventListener("offline", handleWindowChange);
    window.addEventListener("offline", handleWindowChange);
    window.removeEventListener("online", handleWindowChange);
    window.addEventListener("online", handleWindowChange);
    if (request.page !== void 0) {
      window.trxv4.trx_iframe["contentWindow"].postMessage(
        {
          action: "goto",
          page: request.page,
          event: request.event
        },
        "*"
      );
      request.page = void 0;
      request.event = void 0;
    } else {
      if (request.event !== void 0) {
        request.event;
      }
      if (request.event !== void 0 && request.event.action !== void 0) {
        window.trxv4.trx_iframe["contentWindow"].postMessage(
          {
            action: request.event.action,
            params: request.event.params
          },
          "*"
        );
      }
    }
  };
  let fullSrc = src + "?url=" + encodeURIComponent(window.location.href) + "&runid=" + window.trxv4.runid + "&tabid=" + window.trxv4.tabid;
  if (request.grantSupportAccess !== void 0) {
    fullSrc += "&grantSupportAccess=" + request.grantSupportAccess;
  }
  window.trxv4.trx_iframe.src = fullSrc;
  window.trxv4.trx_iframe.frameBorder = 0;
}
function removeApp() {
  closeExtensionIfOpen();
  try {
    window.removeEventListener("scroll", checkScrollEnded, false);
  } catch (e) {
    console.log(e);
  }
}
function hideApp() {
  const extension = document.querySelector("iframe" + APPID);
  if (extension && extension.parentElement) {
    extension.parentElement.style.height = "1px";
    extension.parentElement.style.width = "1px";
  }
}
function resizeApp(request) {
  const extension = document.querySelector("iframe" + APPID);
  if (!extension || !extension.parentElement) return;
  const height = request.height < MIN_HEIGHT ? MIN_HEIGHT : request.height > MAX_HEIGHT ? MAX_HEIGHT : request.height;
  extension.parentElement.style.height = height + "px";
  if (request.width !== void 0) {
    const width = request.width < MIN_WIDTH ? MIN_WIDTH : request.width > MAX_WIDTH ? MAX_WIDTH : request.width;
    extension.parentElement.style.width = width + "px";
  }
}
setupErrorHandling();
async function handleIframeMessage(event) {
  const request = event.data;
  let responsePayload;
  let error;
  if (!request || !request.action || !request.requestId) {
    return;
  }
  try {
    switch (request.action) {
      case "getWindowHeight":
        responsePayload = { height: window.innerHeight - APP_TOP_OFFSET };
        break;
      case "getPageElements":
        if (request.selectors !== void 0) {
          try {
            request.items = JSON.parse(request.selectors);
          } catch (e) {
            console.log(e);
            request.items = void 0;
          }
        }
        if (request.items !== void 0) {
          let keys = Object.keys(request.items);
          let response = {};
          if (keys.length > 0) {
            for (let i = 0; i < keys.length; i++) {
              if (request.items[keys[i]].is_single === "1") {
                response[keys[i]] = getPageElement(request.items[keys[i]]);
              } else {
                response[keys[i]] = getMultiplePageElement(request.items[keys[i]]);
              }
            }
          }
          responsePayload = { response };
        } else if (typeof request.is_single !== "undefined" && request.is_single === 1) {
          let re = getPageElement(request);
          responsePayload = { response: re };
        } else if (typeof request.is_single !== "undefined" && request.is_single === 0 && typeof request.attrbt !== "undefined" && request.attrbt === "innerHTML") {
          let re = getMultiplePageElement(request);
          responsePayload = { response: re };
        }
        break;
      case "listinFeedElements":
        try {
          request.items = JSON.parse(request.selectors);
        } catch (e) {
          console.log(e);
          request.items = void 0;
        }
        startListingToScrollStop(request);
        checkFeedMainPost(request);
        responsePayload = { status: 1, tabid: request.tabid };
        break;
      case "removeListinFeedElements":
        try {
          window.trxv4.scrollRequest = void 0;
          window.removeEventListener("scroll", checkScrollEnded, false);
        } catch (e) {
          console.log(e);
        }
        responsePayload = { status: 1 };
        break;
      case "resize":
        resizeApp(request);
        responsePayload = { status: "ok" };
        break;
      case "hide":
        hideApp();
        responsePayload = { status: "ok" };
        break;
      default:
        console.log("unknown action received from iframe:", request.action);
        return;
    }
  } catch (e) {
    error = e.message;
  }
  if (window.trxv4.iframePort) {
    window.trxv4.iframePort.postMessage({
      action: "response",
      requestId: request.requestId,
      payload: responsePayload,
      error
    });
  }
}
const setupRuntimeConnection = () => {
  try {
    const port = chrome.runtime.connect({ name: "trx_content_script" });
    port.onDisconnect.addListener(() => {
      const portDisconnectObj = chrome.runtime.lastError;
      console.log("port was disconnected:", portDisconnectObj);
      window.trxv4.chromeRuntimePort = void 0;
    });
    return port;
  } catch (e) {
    console.log("failed to connect to background", e);
    return void 0;
  }
};
window.trxv4 = window.trxv4 || {};
window.trxv4 = {
  ...trxv4,
  trx_iframe: null,
  trx_com_iframe: null,
  trx_outer_iframe_styles: null,
  trx_node: void 0,
  MAX_HEIGHT,
  MIN_HEIGHT,
  MAX_WIDTH,
  MIN_WIDTH,
  LEADING_ZEROS,
  runid: chrome.runtime["id"],
  tabid: 0,
  chromeRuntimePort: setupRuntimeConnection(),
  isScrolling: null,
  iframePort: null
};
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !window.trxv4.chromeRuntimePort) {
    window.trxv4.chromeRuntimePort = setupRuntimeConnection();
  }
});
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.address === "background" || request.address === "ui") {
    return;
  }
  if (request.runid === void 0) {
    return;
  }
  if (request.runid !== window.trxv4.runid) {
    return;
  }
  if (request.tabid) {
    window.trxv4.tabid = request.tabid;
  }
  if (request.action === "ping") {
    sendResponse({ status: 1, msg: "pong" });
    return;
  } else if (request.action === "SSOResponse") {
    if (window.location.href.endsWith(".json")) {
      sendResponse({ status: 1, type: "json", re: document.getElementsByTagName("pre")[0].innerText });
    } else {
      sendResponse({ status: 1, type: "script", re: document.getElementsByTagName("script")[0].textContent });
    }
    return false;
  } else if (request.action === "loadNotificationData") {
    chrome.runtime.sendMessage({
      runid: chrome.runtime.id,
      address: "ui",
      action: "loadNotificationData",
      params: {
        apiResponse: request.programs,
        url: request.url
      }
    });
    sendResponse({ status: 1 });
  } else if (request.action === "runNotification") {
    runNotification(request);
    if (window.trxv4.iframePort && !window.trxv4.iframePort.onmessage) {
      window.trxv4.iframePort.onmessage = handleIframeMessage;
    }
    sendResponse({ status: 1 });
  } else if (request.action === "runAPP") {
    runApp(request);
    if (window.trxv4.iframePort && !window.trxv4.iframePort.onmessage) {
      window.trxv4.iframePort.onmessage = handleIframeMessage;
    }
    sendResponse({ status: 1 });
  } else if (request.action === "removeApp") {
    removeApp();
    sendResponse({ status: 1 });
  } else if (request.action === "printToConsole") {
    console.log(request.message);
    sendResponse({ status: 1 });
  } else if (request.action === "injectOperatorActivationButton") {
    let button = document.createElement("button");
    button.id = "impact-operator-activation-button";
    button.innerText = "Login to Extension";
    button.className = "iui-component iui-btn primary";
    button.addEventListener("click", function() {
      let accountId = document.querySelector("#topHelpBox .account-details .account-id").innerHTML;
      if (accountId != void 0 && accountId != null || accountId != "") {
        chrome.storage.local.remove("userSession");
        chrome.storage.local.remove("impactReduxStore");
        chrome.runtime.sendMessage({
          runid: chrome.runtime.id,
          address: "background",
          action: chrome.runtime.id + "-run-app",
          grantSupportAccess: accountId
        });
      }
    });
    let element = document.querySelector("#topHelpBox .account-details .actionsSection .operator-actions .buttons-container");
    let buttonElementLogin = document.querySelector("#topHelpBox .account-details .actionsSection .operator-actions .buttons-container button:nth-child(2)");
    if (buttonElementLogin !== void 0 && buttonElementLogin !== null && buttonElementLogin.attributes.length > 0) {
      button.setAttribute(buttonElementLogin.attributes[0].name, "");
    }
    if (element !== void 0 && element !== null) {
      element.appendChild(button);
    }
    sendResponse({ status: 1 });
  } else if (request.action === "getCurrentPageURL") {
    sendResponse({ url: window.location.href });
  } else if (request.action === "replay-to-page") {
    window.postMessage(request.data, "*");
    sendResponse({ status: 1 });
  } else if (request.action === "replay-to-app") {
    window.trxv4.trx_iframe["contentWindow"].postMessage(request.data, "*");
    sendResponse({ status: 1 });
  } else if (request.action === "focusPage") {
    let f = false;
    let msg = "failed";
    if (request.action === "focusPage") {
      f = true;
      try {
        window.document.body.focus();
        msg = true;
      } catch (error) {
        f = false;
        msg = error;
      }
    }
    return sendResponse({
      status: 1,
      message: msg,
      data: f
    });
  }
  return false;
});
