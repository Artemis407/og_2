# VICIdial Integration Compatibility

Required Ubuntu packages:

- libspreadsheet-read-perl
- libspreadsheet-xlsx-perl

Install with:

    apt-get install -y libspreadsheet-read-perl libspreadsheet-xlsx-perl

VICIdial 5th Gen list loader compatibility patch:

    ops/vicidial/patches/admin-listloader-modern-mariadb.patch

Purpose:

- Support MariaDB STRICT_TRANS_TABLES.
- Use NULL for AUTO_INCREMENT lead_id instead of empty string.
- Normalize blank modify_date.
- Normalize blank gmt_offset_now.
- Default blank gender to U.
- Default blank rank to 0.
- Emit SQL NULL for blank date_of_birth.
- Preserve multi-row batch inserts under strict SQL mode.

After a VICIdial update, verify/apply with:

    cd /var/www/html/vicidial
    patch --dry-run < /root/artemis-design-hub/ops/vicidial/patches/admin-listloader-modern-mariadb.patch

If dry-run succeeds:

    patch < /root/artemis-design-hub/ops/vicidial/patches/admin-listloader-modern-mariadb.patch

Then verify:

    php -l /var/www/html/vicidial/admin_listloader_fifth_gen.php
    perl -MSpreadsheet::Read -MSpreadsheet::XLSX -e 'print "Spreadsheet modules OK\n"'

Note: this patch intentionally excludes temporary TRACE and raw SQL diagnostic output.
