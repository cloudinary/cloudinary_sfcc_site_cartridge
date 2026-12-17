'use strict';

module.exports.Start = function (args) {
    var cloudinaryConstants = require('*/cartridge/scripts/util/cloudinaryConstants');
    var cloudinaryMetadataSvc = require('*/cartridge/scripts/service/cldMetadata');
    var cloudinaryHelper = require('*/cartridge/scripts/helpers/cloudinaryHelpers');
    var jobStepHelpers = require('*/cartridge/scripts/helpers/jobStepHelpers');
    var jobLogger = require('dw/system').Logger.getLogger('Cloudinary', 'CREATE');
    var Status = require('dw/system/Status');

    if (!cloudinaryConstants.CLD_ENABLED) {
        return new Status(Status.ERROR, 'ERROR', 'The Cloudinary cartridge is disabled');
    }

    if (jobStepHelpers.isStepDisabled(args)) {
        return new Status(Status.OK, 'OK', 'Step disabled, skip it...');
    }

    const schema = [
        { "label": "sfcc-product-name", "external_id": "sfcc-product-name", "type": "string" },
        { "label": "sfcc-view-type", "external_id": "sfcc-view-type", "type": "string" },
        { "label": "sfcc-product-brand", "external_id": "sfcc-product-brand", "type": "string" },
        { "label": "sfcc-product-identifier", "external_id": "sfcc-product-identifier", "type": "string" },
        { "label": "sfcc-is-main", "external_id": "sfcc-is-main", "type": "enum", "datasource": { "values": [{ "external_id": "True", "value": "True" }, { "external_id": "False", "value": "False" }] } },
        { "label": "sfcc-gallery-position", "external_id": "sfcc-gallery-position", "type": "integer" },
        { "label": "sfcc-alt-text", "external_id": "sfcc-alt-text", "type": "string" }
    ];

    cloudinaryHelper.getAltTextLocales().forEach(function (locale) {
        var altTextExternalId = cloudinaryHelper.getAltTextSMDExternalId(locale);
        schema.push({ "label": altTextExternalId, "external_id": altTextExternalId, "type": "string" });
    });

    try {
        var existingFields = cloudinaryMetadataSvc.fetchMetadata();
        if (!existingFields) {
            return new Status(Status.ERROR, 'ERROR', 'Unable to retrieve the existing metadata fields from Cloudinary');
        }

        var existingExternalIds = existingFields.map(function (field) {
            return field.external_id;
        });
        var missingFields = schema.filter(function (field) {
            return existingExternalIds.indexOf(field.external_id) === -1;
        });
        if (missingFields.length === 0) {
            return new Status(Status.OK, 'OK', 'All metadata fields already exist');
        }

        var cldResponse = cloudinaryMetadataSvc.createMetadataSchemeCld(missingFields);
        if (!cldResponse.ok) {
            return new Status(Status.ERROR, 'ERROR', 'Error occurred while creating metadata fields: ' + cldResponse.message);
        }
    } catch (e) {
        jobLogger.error('Error occurred while creating metadata, message: {0} at: line number {1}', e.message, e.lineNumber);
        return new Status(Status.ERROR, 'ERROR', e.message);
    }

    return new Status(Status.OK);
};
