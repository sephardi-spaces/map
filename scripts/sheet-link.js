// Shared map page: the link says which Google Sheet to show, e.g. ?sheet=1AbC...
// Everything a Sheet can put on the page is checked here first, because anyone
// could write a link that points to a Sheet that isn't ours.
var SheetLink = (function () {
  var id = new URLSearchParams(location.search).get('sheet') || '';
  var valid = /^[A-Za-z0-9_-]{20,100}$/.test(id);

  function webAddress(value) {
    value = (value || '').trim();
    // "=?" would make jQuery run the reply as a script
    if (!/^https?:\/\//i.test(value) || /(=)\?(?=&|$)|\?\?/.test(value)) return '';
    return value.replace(/["<>`\s]/g, function (c) { return encodeURIComponent(c); });
  }

  function formattedText(value) {
    if (!value || value.indexOf('<') === -1) return value;
    return DOMPurify.sanitize(value, { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'input', 'button'] });
  }

  function plainWord(value) {
    return (value || '').replace(/[^\w #.,()%-]/g, '');
  }

  function cleanChapters(rows) {
    return rows.map(function (row) {
      var out = {};
      Object.keys(row).forEach(function (k) { out[k] = row[k]; });
      ['Chapter', 'Description'].forEach(function (k) { out[k] = formattedText(out[k]); });
      ['Media Link', 'Media Credit Link', 'Overlay', 'GeoJSON Overlay'].forEach(function (k) { out[k] = webAddress(out[k]); });
      ['Marker', 'Marker Color'].forEach(function (k) { out[k] = plainWord(out[k]); });
      if (out['Media Link'].indexOf('youtube.com/') > -1 &&
          !/^https?:\/\/(www\.)?youtube\.com\//i.test(out['Media Link'])) out['Media Link'] = '';
      return out;
    });
  }

  function cleanOptions(rows) {
    return rows.map(function (row) {
      var name = row.Setting, value = row.Customize;
      if (name === constants._mapLogo || name === constants._githubRepo) value = webAddress(value);
      else if (name === constants._authorURL) value = /^[^\s"'<>:]+@[^\s"'<>:]+$/.test(value || '') ? value : webAddress(value);
      else if (/^_(narrative|googleAnalytics|tileProvider$)/.test(keyOf(name))) value = plainWord(value);
      else value = formattedText(value);
      return { Setting: name, Customize: value };
    });
  }

  function keyOf(name) {
    for (var k in constants) if (constants[k] === name) return k;
    return '';
  }

  function showProblem(title, detail) {
    $('div.loader').hide();
    $('<div class="map-problem" role="alert"></div>')
      .append($('<h1></h1>').text(title), $('<p></p>').text(detail))
      .appendTo('body');
  }

  return {
    id: valid ? id : '',
    url: valid ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '',
    cleanChapters: cleanChapters,
    cleanOptions: cleanOptions,
    showProblem: showProblem
  };
})();
var googleDocURL = SheetLink.url;
