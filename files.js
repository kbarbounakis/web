// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const path = require('path');
const fs = require('fs');
const _ = require('lodash');
const { FileNotFoundError, Base26Number, RandomUtils, TraceUtils, AbstractMethodError } = require('@themost/common');
const url = require('url');
const DefaultAttachmentModel = 'Attachment';

/**
 * @param {string} src
 * @param {string} dest
 * @param {Function} callback
 * @private
 */
function copyFile(src, dest, callback) {
    //create read stream
    const source = fs.createReadStream(src);
    //create write stream
    const finalDest = fs.createWriteStream(dest);
    //copy file
    source.pipe(finalDest);
    source.on('end', function() {
        callback();
    });
    source.on('error', function(err) {
        callback(err);
    });
    finalDest.on('error', function(err) {
        callback(err);
    });
}

/**
 * @abstract
 * @classdesc An abstract class that describes a file storage.
 * @property {string} root - Gets or sets a string that represents the physical root path of this file storage
 * @property {string} virtualPath - Gets or sets a string that represents the virtual path of this file storage
 */
class FileStorage {
    constructor() {
        //
    }

    /**
     * @param {HttpContext} context
     * @param {string} src
     * @param {*} attrs
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    copyFrom(context, src, attrs, callback) {
        return callback(new AbstractMethodError());
    }

    copyFromAsync(context, src, attrs) {
        return new Promise((resolve, reject) => {
            this.copyFrom(context, src, attrs, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {string} dest
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    copyTo(context, item, dest, callback) {
        return callback(new AbstractMethodError());
    }

    copyToAsync(context, item, dest) {
        return new Promise((resolve, reject) => {
            this.copyTo(context, item, dest, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    resolvePhysicalPath(context, item, callback) {
        return callback(new AbstractMethodError());
    }

    resolvePhysicalPathAsync(context, item) {
        return new Promise((resolve, reject) => {
            this.resolvePhysicalPath(context, item, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    resolveUrl(context, item, callback) {
        return callback(new AbstractMethodError());
    }

    resolveUrlAsync(context, item) {
        return new Promise((resolve, reject) => {
            this.resolveUrl(context, item, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    createReadStream(context, item, callback) {
        return callback(new AbstractMethodError());
    }

    createReadStreamAsync(context, item) {
        return new Promise((resolve, reject) => {
            this.createReadStream(context, item, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {Function} callback
     */
    init(callback) {
        return callback(new AbstractMethodError());
    }

    initAsync() {
        return new Promise((resolve, reject) => {
            this.init((err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} query
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    find(context, query, callback) {
        return callback(new AbstractMethodError());
    }

    findAsync(context, query) {
        return new Promise((resolve, reject) => {
            this.find(context, query, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} query
     * @param {Function} callback
     */
    // eslint-disable-next-line no-unused-vars
    findOne(context, query, callback) {
        return callback(new AbstractMethodError());
    }

    findOneAsync(context, query) {
        return new Promise((resolve, reject) => {
            this.findOne(context, query, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {function(Error=,*=)} callback
     */
    // eslint-disable-next-line no-unused-vars
    remove(context, item, callback) {
        return callback(new AbstractMethodError());
    }

    removeAsync(context, item) {
        return new Promise((resolve, reject) => {
            this.remove(context, item, (err, result) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(result);
                }
            });
        });
    }

}

/**
 * @classdesc AttachmentFileSystemStorage class describes a file storage for attachments' management on local file system.
 * @augments FileStorage
 */
class AttachmentFileSystemStorage extends FileStorage {
    /**
     * @param {string} physicalPath The root directory of this storage
     */
    constructor(physicalPath) {
        super();
        this.root = physicalPath;
        this.virtualPath = null;
    }

    /**
     * Ensures that the root directory of this storage exists
     * @param {function(Error=)} callback
     */
    ensure(callback) {
        const self = this;
        callback = callback || function() {};
        if (self._initialized) {
            return callback();
        }
        if (self.root == null) {
            return callback(new Error('The file system storage root directory cannot be empty at this context.'));
        }
        else {
            //check directory existence
            fs.exists(self.root, function(exists) {
                if (exists) {
                    self._initialized = true;
                    callback();
                }
                else {
                    fs.mkdir(self.root,function(err) {
                        if (err) {
                            TraceUtils.error(err);
                            callback(new Error('An error occured while trying to initialize file system storage.'));
                        }
                        else {
                            self._initialized = true;
                            callback();
                        }
                    });
                }
            });
        }
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {function} callback
     */
    save(context, item, callback) {
        const self = this;
        self.ensure(function(err) {
            if (err) {
                callback(err);
            }
            else {
                if (item == null || typeof item !== 'object') {
                    return callback(new Error('Invalid argument. Expected object.'));
                }
                let type = DefaultAttachmentModel;
                if (Object.prototype.hasOwnProperty.call(item, 'additionalType')) {
                    if (item.additionalType != null) {
                        type = item.additionalType;
                    }
                }
                const attachments = context.model(type);
                if (attachments == null) {
                    return callback(new Error('Attachment model cannot be found.'));
                }
                //file default version
                item.version = item.version || 1;
                //file status (false) not published
                item.published = item.published || false;
                if (typeof item.alternateName === 'undefined' || item.alternateName === null) {
                    item.alternateName = RandomUtils.randomChars(12);
                }
                //set url
                let virtualPath = self.virtualPath;
                virtualPath += /\/$/.test(virtualPath) ? '' : '/';
                item.url = url.resolve(virtualPath, item.alternateName);
                //save attachment
                attachments.save(item, function(err) {
                    callback(err);
                });
            }
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} query
     * @param {Function} callback
     */
    findOne(context, query, callback) {
        const self = this;
        self.ensure(function(err) {
            if (err) {
                callback(err);
            }
            else {
                if (_.isNil(query)) {
                    callback();
                    return;
                }
                let type = DefaultAttachmentModel;
                if (Object.prototype.hasOwnProperty.call(query, 'additionalType')) {
                    if (query.additionalType != null) {
                        type = query.additionalType;
                    }
                }
                const attachments = context.model(type);
                if (_.isNil(attachments)) {
                    callback(new Error('Target model cannot be found.'));
                }
                attachments.find(query).first(callback);
            }
        });
    }

    /**
     *
     * @param {HttpContext} context
     * @param {*} item
     * @param {Function} callback
     */
    resolvePhysicalPath(context, item, callback) {
        const id = item.id, self = this;
        let file_id;
        if (id) {
            file_id = Base26Number.toBase26(id);
            callback(null, path.join(self.root, file_id.substr(0,1), file_id));
        }
        else {
            self.findOne(context, item, function(err, result) {
                if (err) {
                    callback(err);
                }
                else {
                    if (_.isNil(result)) {
                        callback(new Error('Item cannot be found'));
                    }
                    else {
                        file_id = Base26Number.toBase26(result.id);
                        callback(null, path.join(self.root, file_id.substr(0,1), file_id));
                    }
                }
            });
        }
    }

    /**
     *
     * @param {HttpContext} context
     * @param {*} item
     * @param {function(Error=,string=)} callback
     */
    resolveUrl(context, item, callback) {
        const alternateName = item.alternateName, self = this;
        // get virtual path
        let virtualPath = self.virtualPath;
        virtualPath += /\/$/.test(virtualPath) ? '' : '/';
        if (alternateName) {
            callback(null, url.resolve(virtualPath, alternateName));
        }
        else {
            self.findOne(context, item, function(err, result) {
                if (err) {
                    callback(err);
                }
                else {
                    if (_.isNil(result)) {
                        callback(new Error('Item cannot be found'));
                    }
                    else {
                        callback(null, url.resolve(virtualPath, result.alternateName));
                    }
                }
            });
        }
    }

    /**
     * @param {HttpContext} context
     * @param {*} item
     * @param {Function} callback
     */
    createReadStream(context, item, callback) {
        const self = this;
        self.findOne(context, item, function(err, result) {
            if (err) {
                callback(err);
            }
            else {
                if (_.isNil(result)) {
                    callback(new Error('Item cannot be found'));
                }
                else {
                    //get file id
                    const file_id = Base26Number.toBase26(result.id);
                    //create file path
                    const filePath = path.join(self.root, file_id.substr(0,1), file_id);
                    //check file
                    fs.exists(filePath, function(exists) {
                        if (!exists) {
                            callback(new FileNotFoundError());
                        }
                        else {
                            callback(null, fs.createReadStream(filePath));
                        }
                    });
                }
            }
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} query
     * @param {Function} callback
     */
    exists(context, query, callback) {
        callback = callback || function() {};
        this.findOne(context, query, function(err, result) {
            if (err) {
                TraceUtils.error(err);
                callback(false);
            }
            else {
                callback(!_.isNil(result));
            }
        });
    }

    /**
     * @param {HttpContext} context
     * @param {*} query
     * @param {function(Error=,*=)} callback
     */
    find(context, query, callback) {
        const self = this;
        self.ensure(function(err) {
            if (err) {
                callback(err);
            }
            else {
                if (_.isNil(query)) {
                    callback();
                }
                else {
                    let type = DefaultAttachmentModel;
                    if (Object.prototype.hasOwnProperty.call(query, 'additionalType')) {
                        if (query.additionalType != null) {
                            type = query.additionalType;
                        }
                    }
                    const attachments = context.model(type);
                    if (_.isNil(attachments)) {
                        callback(new Error('Target model cannot be found.'));
                    }
                    attachments.find(query).all(callback)
                }
            }
        });
    }

    /**
     * @param {function(Error=)} callback
     */
    init(callback) {
        this.ensure(callback);
    }

    /**
     * @param {HttpContext} context
     * @param {string} src
     * @param {*} attrs
     * @param {Function} callback
     */
    copyFrom(context, src, attrs, callback) {
        const self = this;
        callback = callback || function() {};
        self.ensure(function(err) {
            if (err) {
                callback(err);
            }
            else {
                const filename = path.basename(src);
                attrs = attrs || {};
                //set file composition name
                attrs.name = attrs.name || filename;
                //check source file
                fs.exists(src, function(exists) {
                    if (!exists) {
                        callback(new Error('The source file cannot be found'));
                    }
                    else {
                        //save attributes
                        //insert item attributes
                        self.save(context, attrs, function(err) {
                            if (err) {
                                callback(err);
                            }
                            else {
                                //file operation (save to folder)
                                const file = Base26Number.toBase26(attrs.id);
                                fs.exists(path.join(self.root, file.substr(0,1)), function(exists) {
                                    if (exists) {
                                        copyFile(src,path.join(self.root, file.substr(0,1), file), function(err) {
                                            callback(err);
                                        });
                                    }
                                    else {
                                        fs.mkdir(path.join(self.root, file.substr(0,1)), function(err) {
                                            if (err) {
                                                callback(err);
                                            }
                                            else {
                                                copyFile(src,path.join(self.root, file.substr(0,1), file), function(err) {
                                                    callback(err);
                                                });
                                            }
                                        });
                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
    }

    /**
     * @param {HttpContext} context
     * @param {string|*} item
     * @param {string} dest
     * @param {Function} callback
     */
    copyTo(context, item, dest, callback) {
        const self = this;
        callback = callback || function() {};
        self.ensure(function(err) {
            if (err) {
                callback(err);
            }
            else {
                if (_.isNil(item)) {
                    callback(new Error('The source item cannot be empty at this context'));
                    self.findOne(context, item, function(err, result) {
                        if (err) {
                            callback(err);
                        }
                        else {
                            if (_.isNil(result)) {
                                callback(new Error('The source item cannot be found.'));
                            }
                            else {
                                const file = Base26Number.toBase26(result.id), src = path.join(self.root, file.substr(0,1), file);
                                fs.exists(src, function(exists) {
                                    if (!exists) {
                                        callback(new Error('The source file cannot be found.'));
                                    }
                                    else {
                                        const destFile = path.join(dest, result.name);
                                        copyFile(src, destFile, function(err) {
                                            callback(err, destFile);
                                        });
                                    }
                                });
                            }
                        }
                    });
                }
            }
        });
    }
}

module.exports = {
    FileStorage,
    AttachmentFileSystemStorage
}
