import pgp from 'pg-promise';
import dotenv from 'dotenv';
import {validateAccessToken} from "./middleware/authorization.js"
dotenv.config();

// Creates connection to the database
const connection = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: process.env.POSTGRES_PORT || 5432,
    database: process.env.POSTGRES_DATABASE,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,

    ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false
};
export const db = pgp()(connection);


// Lists all rows of the given table (using pagination)
export const listAll = async (req, res, table, limit = 5, filterableValues) => {
    let page = req.query.page || 1;
    let filters = "";

    // Constructs filter query (also removes values that table cannot be filtered by)
    let params = req.query;
    for (var key in params) {
        if (filterableValues.includes(key)) {
            if (filters == "") filters = filters + "WHERE ";
            else filters = filters + " and "

            if (key == "title") filters = filters + `${key} LIKE '%${params[key]}%'`;
            else if (key == "created_at") filters = filters + `${key} >= '${params[key]}'`;
        }
    }

    // Checks if page is a valid number
    if (isNaN(page)) {
        console.log(`GET ${table} error:`, `Invalid page number`);
        res.status(400).json({ message: "Invalid page number" });
        return;
    }

    // Constructs query
    const query =
        `select * from ${table} ${filters}
        OFFSET ${(page - 1) * limit} ROWS FETCH NEXT ${limit} ROWS ONLY`

    try {
        // Makes the request to get the elements
        db.manyOrNone(query)
            .then((data) => {
                console.log(`GET ${table} results:`, data);
                const pages = getPages(table, page, params)
                let links = JSON.parse(`{"previous": ${pages[0]}, "next": ${pages[1]}}`)
                res.status(200).json({ data: data, links: links });
            })
            .catch((error) => {
                console.log(`GET ${table} error:`, error);
                res.status(400).json({ message: "Bad request" });
            });

    } catch (error) {
        console.error(`GET ${table} error:`, error);
        res.status(400).json({ message: "Bad request" });
    }
};


// Gets specific row of given table
export const getOne = async (req, res, table, element) => {
    const id = req.params.id;
    const query = (`select * from ${table} where id = ${id}`);

    // Checks if id is a valid number
    if (isNaN(id)) {
        console.log(`GET ${element} error:`, `Invalid id`);
        res.status(400).json({ message: "Invalid id" });
        return;
    }

    try {
        db.oneOrNone(query)
            .then((data) => {
                // Checks if element with id exists
                if (data == null) {
                    console.log(`GET ${element} error:`, `${element} with id ${id} not found`);
                    res.status(404).json({ message: `${element} not found` });
                } else {
                    // Gets element (if it exists)
                    console.log(`GET ${element} results:`, data);
                    let url = `"http://localhost:3000/${table}/${id}"`
                    let links = JSON.parse(`{"update": ${url}, "delete": ${url}}`)
                    res.status(200).json({ data: data, links: links });
                }
            })
            .catch((error) => {
                console.log(`GET ${element} error:`, error);
                res.status(400).json({ message: "Bad request" });
            });

    } catch (error) {
        console.error(`GET ${element} error:`, error);
        res.status(400).json({ message: "Bad request" });
    }
};


// Deletes specific row of given table
export const deleteOne = async (req, res, table, element) => {
    const id = req.params.id;
    const getQuery = (`select * from ${table} where id = ${id}`);
    const deleteQuery = (`delete from ${table} where id = ${id}`);

    // Checks if authorization validation should be applied
    var user;
    if (table == "posts" || table == "comments") {
        // Checks if user is authenticated
        user = await validateAccessToken(req, res);
        if (user?.message) {
            return res.status(parseInt(user.status)).json({ message: user.message });
        }
    }

    // Checks if id is a valid number
    if (isNaN(id)) {
        console.log(`DELETE ${element} error:`, `Invalid id`);
        res.status(400).json({ message: "Invalid id" });
        return;
    }

    try {
        // Checks if element with id exists
        db.oneOrNone(getQuery)
            .then((data) => {
                if (data == null) {
                    console.log(`DELETE ${element} error:`, `${element} with id ${id} not found`);
                    res.status(404).json({ message: `${element} not found` });
                } else {
                    // Checks if authorization validation should be applied
                    if (table == "posts" || table == "comments") {
                        
                        // Checks if user is owner of this resource or has Admin privileges
                        if (user.id != data.creator_id && !user.is_admin) {
                            return res.status(403).json({ message: "Unauthorized: not owner of this resource" });
                        }
                    }

                    // Tries to delete the element with id (if it exists)
                    db.query(deleteQuery)
                        .then((data) => {
                            console.log(`DELETE ${element} results:`, data);
                            res.status(200).json(data);
                        })
                        .catch((error) => {
                            console.log(`${element} User error:`, error);
                            res.status(400).json({ message: "Bad request" });
                        });
                }
            })
            .catch((error) => {
                console.log(`${element} User error:`, error);
                res.status(400).json({ message: "Bad request" });
            });

    } catch (error) {
        console.error(`${element} User error:`, error);
        res.status(400).json({ message: "Bad request" });
    }
};


// Helper methods

const getPages = (table, currentPage, params) => {
    let prevPage = parseInt(currentPage) - 1
    let nextPage = parseInt(currentPage) + 1

    let url = `"/api/${table}`
    let previous = `${url}?page=${prevPage}`
    let next = `${url}?page=${nextPage}`

    for (var key in params) {
        if (key == "page") continue
        previous = `${previous}&${key}=${params[key]}`
        next = `${next}&${key}=${params[key]}`
    }

    previous = currentPage != 1 ? `${previous}"` : `""`
    next = `${next}"`

    return [previous, next]
}

export const getUserByEmail = async (email) => {
    const query = (`select * from users where email = '${email}'`);

    return new Promise((resolve, reject) => {
        try {
            db.oneOrNone(query)
                .then((data) => {
                    // Checks if element with id exists
                    if (data == null) {
                        console.log(`GET User error:`, `User with email ${email} not found`);
                        resolve(data);
                    } else {
                        // Gets element (if it exists)
                        console.log(`GET User results:`, data);
                        resolve(data);
                    }
                })
                .catch((error) => {
                    console.log(`GET User error:`, error);
                    reject(error)
                });

        } catch (error) {
            console.error(`GET User error:`, error);
            reject(error)
        }
    });
}