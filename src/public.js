/* global bplde_obj */
import "./public.css";

document.addEventListener("DOMContentLoaded", function () {
  // Handle direct download tracking
  const directDownloads = document.querySelectorAll('.ppv-direct-download');
  directDownloads.forEach(btn => {
      btn.addEventListener('click', function(e) {
          if (typeof bplde_obj === 'undefined') return;
          e.preventDefault();
          
          const docId = this.dataset.docId;
          const self = this;
          const originalContent = self.innerHTML;
          self.innerHTML = 'Downloading...';

          // Open tab before AJAX to avoid popup blockers
          let newTab = null;
          if (self.dataset.behavior === 'newtab') {
              newTab = window.open('about:blank', '_blank');
          }

          // Track and then redirect
          jQuery.ajax({
              url: bplde_obj.ajax_url,
              type: 'POST',
              data: {
                  action: 'de_track_download',
                  nonce: bplde_obj.track_nonce,
                  document_id: docId
              },
              success: function(response) {
                  if (response.success) {
                      // Update counter label if it exists
                      const countLabel = self.closest('p, div').querySelector('.ppv-download-count');
                      if (countLabel) {
                          countLabel.innerText = response.data.count + ' downloads';
                      }

                      // Redirect to download endpoint with the new nonce
                      let downloadUrl = bplde_obj.rest_url + 'download/' + docId + '?de_nonce=' + response.data.nonce;
                      // Only present for logged-in users; see the rest_nonce comment in PHP.
                      if (bplde_obj.rest_nonce) {
                          downloadUrl += '&_wpnonce=' + encodeURIComponent(bplde_obj.rest_nonce);
                      }
                      if (self.dataset.behavior === 'newtab' && newTab) {
                          newTab.location.href = downloadUrl;
                      } else {
                          window.location.href = downloadUrl;
                      }
                      
                      // Reset button text after a bit
                      setTimeout(() => {
                          self.innerHTML = originalContent;
                      }, 1000);
                  } else {
                      // The refusal payload is an object; a spent download allowance carries a
                      // message written for the visitor, so show that rather than "[object Object]".
                      const data = response.data || {};
                      const message = (typeof data === 'string') ? data : (data.message || 'Unknown error');
                      alert(data.limit_reached ? message : 'Tracking error: ' + message);
                      self.innerHTML = originalContent;
                      if (newTab) newTab.close();
                  }
              },
              error: function() {
                  self.innerHTML = originalContent;
                  if (newTab) newTab.close();
              }
          });
      });
  });

});
