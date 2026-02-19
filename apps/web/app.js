(function () {
  const form = document.getElementById('lbb-form');
  const submitButton = document.getElementById('submitButton');
  const errorEl = document.getElementById('error');
  const resultEl = document.getElementById('result');

  const inputTextEl = document.getElementById('inputText');
  const toneEl = document.getElementById('tone');
  const userLanguageEl = document.getElementById('userLanguage');
  const keepUntranslatedEl = document.getElementById('keepUntranslated');

  const detectedLanguageEl = document.getElementById('detectedLanguage');
  const inputInUserLanguageEl = document.getElementById('inputInUserLanguage');
  const responseInUserLanguageEl = document.getElementById('responseInUserLanguage');
  const responseInOriginalLanguageEl = document.getElementById('responseInOriginalLanguage');

  const copyUserResponseBtn = document.getElementById('copyUserResponse');
  const copyOriginalResponseBtn = document.getElementById('copyOriginalResponse');

  const apiBaseUrl =
    (window.__LBB_CONFIG__ && window.__LBB_CONFIG__.API_BASE_URL) || 'http://localhost:4000';

  function showError(message) {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }

  function clearError() {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }

  function setLoading(isLoading) {
    submitButton.disabled = isLoading;
    submitButton.textContent = isLoading ? 'Processing...' : 'Process';
  }

  function renderResult(data) {
    detectedLanguageEl.textContent = data.detectedLanguage;
    inputInUserLanguageEl.textContent = data.inputInUserLanguage;
    responseInUserLanguageEl.textContent = data.responseInUserLanguage;
    responseInOriginalLanguageEl.textContent = data.responseInOriginalLanguage;
    resultEl.classList.remove('hidden');
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      showError('Copy failed. Clipboard permissions may be blocked in your browser.');
    }
  }

  copyUserResponseBtn.addEventListener('click', function () {
    copyText(responseInUserLanguageEl.textContent || '');
  });

  copyOriginalResponseBtn.addEventListener('click', function () {
    copyText(responseInOriginalLanguageEl.textContent || '');
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearError();
    resultEl.classList.add('hidden');

    const inputText = inputTextEl.value.trim();
    if (!inputText) {
      showError('Original input is required.');
      return;
    }

    const keepUntranslated = keepUntranslatedEl.value
      .split(',')
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);

    const payload = {
      userLanguage: userLanguageEl.value.trim() || 'en',
      tone: toneEl.value,
      inputText: inputText,
      keepUntranslated: keepUntranslated.length ? keepUntranslated : undefined
    };

    setLoading(true);

    try {
      const response = await fetch(apiBaseUrl + '/api/lbb/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data && data.error ? data.error : 'Request failed.');
      }

      if (
        !data ||
        typeof data.detectedLanguage !== 'string' ||
        typeof data.inputInUserLanguage !== 'string' ||
        typeof data.responseInUserLanguage !== 'string' ||
        typeof data.responseInOriginalLanguage !== 'string'
      ) {
        throw new Error('API returned an invalid response shape.');
      }

      renderResult(data);
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  });
})();